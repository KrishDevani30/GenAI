"""
Papers router - handles paper upload, search, CRUD operations.
Implements all paper-related endpoints.
"""

from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks, status
from loguru import logger

from research_paper.schemas.paper import (
    ArxivSearchRequest,
    PaperIngestRequest,
    PaperFilterRequest,
    PaperUploadResponse,
    ArxivSearchResponse,
    PaperListResponse,
    PaperDetail,
    PaperSummary,
    PaperDeleteResponse,
    APIResponse,
)
from research_paper.models.paper import Paper, PaperSource, PaperStatus
from research_paper.repositories.paper_repo import PaperRepository
from research_paper.services.paper_search import PaperSearchService
from research_paper.services.pdf_parser import PDFParserService
from research_paper.services.indexing import IndexingService
from research_paper.dependencies.deps import (
    get_paper_repository,
    get_paper_search_service,
    get_pdf_parser_service,
    get_indexing_service,
)
from research_paper.utils.file_utils import (
    save_upload_file,
    calculate_file_hash,
    validate_file_extension,
    validate_file_size,
    get_upload_path,
    delete_file,
)

router = APIRouter(prefix="/papers", tags=["papers"])


# ============================================================================
# Background Tasks
# ============================================================================

async def process_paper_background(
    paper_id: str,
    file_path: str,
    parser: PDFParserService,
    indexer: IndexingService
):
    """
    Background task to parse and index a paper.
    
    Args:
        paper_id: Paper document ID
        file_path: Path to PDF file
        parser: PDF parser service
        indexer: Indexing service
    """
    try:
        # Get paper
        repo = PaperRepository()
        paper = await repo.get_by_id(paper_id)
        if not paper:
            logger.error(f"Paper {paper_id} not found for processing")
            return
        
        # Mark as parsing
        await paper.mark_as_parsing()
        
        # Parse PDF
        from pathlib import Path
        parsed_data = await parser.parse_pdf(Path(file_path))
        
        # Update paper with parsed content
        paper.full_text = parsed_data["full_text"]
        paper.sections = parsed_data["sections"]
        await paper.save()
        
        # Mark as indexing
        await paper.mark_as_indexing()
        
        # Index to Pinecone
        num_chunks = await indexer.index_paper(
            paper_id=paper_id,
            text=parsed_data["full_text"],
            metadata={
                "title": paper.title,
                "authors": paper.authors,
                "source": paper.source,
            },
            sections=parsed_data["sections"]
        )
        
        # Mark as ready
        await paper.mark_as_ready(
            namespace=f"paper_{paper_id}",
            num_chunks=num_chunks
        )
        
        logger.info(f"Successfully processed paper {paper_id}")
        
    except Exception as e:
        logger.error(f"Failed to process paper {paper_id}: {str(e)}")
        # Mark as failed
        if paper:
            await paper.mark_as_failed(str(e))


# ============================================================================
# Endpoints
# ============================================================================

@router.post("/upload", response_model=APIResponse, status_code=status.HTTP_201_CREATED)
async def upload_paper(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    repo: PaperRepository = Depends(get_paper_repository),
    parser: PDFParserService = Depends(get_pdf_parser_service),
    indexer: IndexingService = Depends(get_indexing_service),
):
    """
    Upload a PDF paper for processing.
    
    The paper will be parsed and indexed in the background.
    """
    # Validate file extension
    if not validate_file_extension(file.filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are allowed"
        )
    
    # Get file path
    file_path = get_upload_path(file.filename)
    
    # Save file
    file_size = await save_upload_file(file, file_path)
    
    # Validate file size
    if not validate_file_size(file_size):
        await delete_file(str(file_path))
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds maximum allowed size"
        )
    
    # Calculate file hash for deduplication
    file_hash = await calculate_file_hash(file_path)
    
    # Check if paper already exists
    existing = await repo.get_by_file_hash(file_hash)
    if existing:
        await delete_file(str(file_path))
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This paper already exists (ID: {existing.id})"
        )
    
    # Create paper document
    paper = await repo.create({
        "title": file.filename.replace(".pdf", ""),  # Will be updated after parsing
        "authors": [],
        "source": PaperSource.UPLOAD,
        "file_path": str(file_path),
        "file_size_bytes": file_size,
        "file_hash": file_hash,
        "status": PaperStatus.UPLOADED,
    })
    
    # Schedule background processing
    background_tasks.add_task(
        process_paper_background,
        str(paper.id),
        str(file_path),
        parser,
        indexer
    )
    
    response_data = PaperUploadResponse(
        paper_id=str(paper.id),
        title=paper.title,
        status=paper.status
    )
    
    return APIResponse.success_response(
        data=response_data.model_dump(),
        message="Paper uploaded successfully. Processing in background."
    )


@router.post("/arxiv", response_model=APIResponse, status_code=status.HTTP_201_CREATED)
async def ingest_arxiv_paper(
    background_tasks: BackgroundTasks,
    request: PaperIngestRequest,
    repo: PaperRepository = Depends(get_paper_repository),
    search_service: PaperSearchService = Depends(get_paper_search_service),
    parser: PDFParserService = Depends(get_pdf_parser_service),
    indexer: IndexingService = Depends(get_indexing_service),
):
    """
    Ingest a paper directly from ArXiv by ID.
    
    Downloads the PDF, creates a record, and processes it in the background.
    """
    import traceback
    arxiv_id = request.arxiv_id.strip()
    
    # Check if paper with this ArXiv ID already exists
    existing_arxiv = await repo.get_by_arxiv_id(arxiv_id)
    if existing_arxiv:
        return APIResponse.success_response(
            data={
                "paper_id": str(existing_arxiv.id), 
                "status": existing_arxiv.status,
                "title": existing_arxiv.title
            },
            message=f"Paper {arxiv_id} already exists."
        )

    try:
        # Get metadata first to verify existence and get title
        metadata = await search_service.get_paper_metadata(arxiv_id)
        
        # Download PDF
        # Note: download_paper handles rate limiting
        file_path = await search_service.download_paper(
            arxiv_id=arxiv_id,
            pdf_url=metadata["pdf_url"]
        )
        
        # Calculate file hash for deduplication (check file hash too)
        file_hash = await calculate_file_hash(file_path)
        existing_hash = await repo.get_by_file_hash(file_hash)
        
        if existing_hash:
            # Clean up downloaded file as we don't need it
            await delete_file(str(file_path))
            return APIResponse.success_response(
                data={
                    "paper_id": str(existing_hash.id), 
                    "status": existing_hash.status,
                    "title": existing_hash.title
                },
                message=f"Paper already exists (detected via file hash)."
            )
            
        # Get file size
        import os
        file_size = os.path.getsize(file_path)
        
        # Create paper document
        paper = await repo.create({
            "title": metadata["title"],
            "authors": metadata["authors"],
            "abstract": metadata["abstract"],
            "publication_date": metadata["publication_date"],
            "source": PaperSource.ARXIV,
            "arxiv_id": arxiv_id,
            "arxiv_url": metadata["arxiv_url"],
            "pdf_url": metadata["pdf_url"],
            "doi": metadata["doi"],
            "file_path": str(file_path),
            "file_size_bytes": file_size,
            "file_hash": file_hash,
            "status": PaperStatus.UPLOADED,
        })
        
        # Schedule background processing
        background_tasks.add_task(
            process_paper_background,
            str(paper.id),
            str(file_path),
            parser,
            indexer
        )
        
        response_data = PaperUploadResponse(
            paper_id=str(paper.id),
            title=paper.title,
            status=paper.status,
            message="Paper ingested from ArXiv successfully. Processing in background."
        )
        
        return APIResponse.success_response(
            data=response_data.model_dump(),
            message="Paper ingested successfully"
        )
        
    except Exception as e:
        logger.error(f"Failed to ingest ArXiv paper {arxiv_id}: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to ingest paper: {str(e)}"
        )


@router.post("/search", response_model=APIResponse)
async def search_arxiv(
    request: ArxivSearchRequest,
    search_service: PaperSearchService = Depends(get_paper_search_service),
):
    """
    Search ArXiv for papers.
    
    Returns search results without downloading or storing papers.
    This endpoint works without MongoDB connection.
    """
    try:
        # Search ArXiv
        papers_data = await search_service.search_papers(
            query=request.query,
            max_results=request.max_results,
            sort_by=request.sort_by
        )
        
        # Format results
        results = []
        for paper in papers_data:
            results.append({
                "arxiv_id": paper.get("arxiv_id"),
                "title": paper.get("title"),
                "authors": paper.get("authors", []),
                "abstract": paper.get("abstract"),
                "published": paper.get("publication_date"),
                "pdf_url": paper.get("pdf_url"),
                "arxiv_url": paper.get("arxiv_url"),
                "doi": paper.get("doi")
            })
        
        return APIResponse.success_response(
            data={
                "results": results,
                "total_results": len(results)
            },
            message=f"Found {len(results)} papers on ArXiv"
        )
        
    except Exception as e:
        logger.error(f"ArXiv search failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"ArXiv search failed: {str(e)}"
        )


@router.get("", response_model=APIResponse)
async def list_papers(
    status: str = None,
    source: str = None,
    search_query: str = None,
    limit: int = 50,
    skip: int = 0,
    repo: PaperRepository = Depends(get_paper_repository),
):
    """List all papers with optional filtering."""
    from research_paper.models.paper import PaperStatus, PaperSource
    
    # Convert string to enum if provided
    status_enum = PaperStatus(status) if status else None
    source_enum = PaperSource(source) if source else None
    
    papers, total = await repo.list_papers(
        status=status_enum,
        source=source_enum,
        search_query=search_query,
        limit=limit,
        skip=skip
    )
    
    paper_summaries = [PaperSummary.model_validate(p) for p in papers]
    
    response_data = PaperListResponse(
        total=total,
        papers=paper_summaries,
        limit=limit,
        skip=skip
    )
    
    return APIResponse.success_response(
        data=response_data.model_dump(),
        message=f"Retrieved {len(papers)} papers"
    )


@router.get("/{paper_id}", response_model=APIResponse)
async def get_paper(
    paper_id: str,
    repo: PaperRepository = Depends(get_paper_repository),
):
    """Get detailed information about a specific paper."""
    paper = await repo.get_by_id(paper_id)
    
    if not paper:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paper {paper_id} not found"
        )
    
    paper_detail = PaperDetail.model_validate(paper)
    
    return APIResponse.success_response(
        data=paper_detail.model_dump(),
        message="Paper retrieved successfully"
    )


@router.delete("/{paper_id}", response_model=APIResponse)
async def delete_paper(
    paper_id: str,
    repo: PaperRepository = Depends(get_paper_repository),
    indexer: IndexingService = Depends(get_indexing_service),
):
    """Delete a paper and its vector embeddings."""
    paper = await repo.get_by_id(paper_id)
    
    if not paper:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paper {paper_id} not found"
        )
    
    # Delete from Pinecone
    if paper.status == PaperStatus.READY:
        await indexer.delete_paper_index(paper_id)
    
    # Delete file
    await delete_file(paper.file_path)
    
    # Delete from database
    await repo.delete(paper_id)
    
    response_data = PaperDeleteResponse(
        paper_id=paper_id,
        title=paper.title
    )
    
    return APIResponse.success_response(
        data=response_data.model_dump(),
        message="Paper deleted successfully"
    )
