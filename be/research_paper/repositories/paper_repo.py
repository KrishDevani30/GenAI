"""
Repository for Paper database operations.
Implements data access layer following repository pattern.
"""

from typing import List, Optional
from datetime import datetime
from beanie import PydanticObjectId
from beanie.operators import In, RegEx

from research_paper.models.paper import Paper, PaperStatus, PaperSource
from loguru import logger


class PaperRepository:
    """
    Repository for Paper CRUD operations.
    Encapsulates all database queries for papers.
    """
    
    @staticmethod
    async def create(paper_data: dict) -> Paper:
        """
        Create a new paper document.
        
        Args:
            paper_data: Dictionary with paper fields
            
        Returns:
            Created Paper document
        """
        paper = Paper(**paper_data)
        await paper.insert()
        logger.info(f"Created paper: {paper.id} - {paper.title}")
        return paper
    
    @staticmethod
    async def get_by_id(paper_id: str) -> Optional[Paper]:
        """
        Retrieve a paper by ID.
        
        Args:
            paper_id: Paper document ID
            
        Returns:
            Paper document or None if not found
        """
        try:
            return await Paper.get(PydanticObjectId(paper_id))
        except Exception as e:
            logger.error(f"Error retrieving paper {paper_id}: {str(e)}")
            return None
    
    @staticmethod
    async def get_by_arxiv_id(arxiv_id: str) -> Optional[Paper]:
        """
        Retrieve a paper by ArXiv ID.
        
        Args:
            arxiv_id: ArXiv identifier (e.g., "2301.12345")
            
        Returns:
            Paper document or None if not found
        """
        return await Paper.find_one(Paper.arxiv_id == arxiv_id)
    
    @staticmethod
    async def get_by_file_hash(file_hash: str) -> Optional[Paper]:
        """
        Check if a paper with this file hash already exists (deduplication).
        
        Args:
            file_hash: MD5 hash of the PDF file
            
        Returns:
            Paper document or None if not found
        """
        return await Paper.find_one(Paper.file_hash == file_hash)
    
    @staticmethod
    async def list_papers(
        status: Optional[PaperStatus] = None,
        source: Optional[PaperSource] = None,
        search_query: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 50,
        skip: int = 0
    ) -> tuple[List[Paper], int]:
        """
        List papers with optional filtering.
        
        Args:
            status: Filter by processing status
            source: Filter by paper source
            search_query: Search in title (case-insensitive)
            start_date: Filter papers created after this date
            end_date: Filter papers created before this date
            limit: Maximum number of results
            skip: Number of results to skip (pagination)
            
        Returns:
            Tuple of (list of papers, total count)
        """
        # Build query
        query = {}
        
        if status:
            query["status"] = status
        
        if source:
            query["source"] = source
        
        if search_query:
            # Case-insensitive regex search on title
            query["title"] = {"$regex": search_query, "$options": "i"}
        
        if start_date:
            query.setdefault("created_at", {})["$gte"] = start_date
        
        if end_date:
            query.setdefault("created_at", {})["$lte"] = end_date
        
        # Execute query
        papers = await Paper.find(query).skip(skip).limit(limit).to_list()
        total = await Paper.find(query).count()
        
        return papers, total
    
    @staticmethod
    async def get_ready_papers() -> List[Paper]:
        """
        Get all papers that are fully processed and ready for queries.
        
        Returns:
            List of ready papers
        """
        return await Paper.find(Paper.status == PaperStatus.READY).to_list()
    
    @staticmethod
    async def get_by_ids(paper_ids: List[str]) -> List[Paper]:
        """
        Retrieve multiple papers by their IDs.
        
        Args:
            paper_ids: List of paper document IDs
            
        Returns:
            List of Paper documents
        """
        object_ids = [PydanticObjectId(pid) for pid in paper_ids]
        return await Paper.find(In(Paper.id, object_ids)).to_list()
    
    @staticmethod
    async def update(paper: Paper) -> Paper:
        """
        Update an existing paper document.
        
        Args:
            paper: Paper document with updated fields
            
        Returns:
            Updated Paper document
        """
        paper.updated_at = datetime.utcnow()
        await paper.save()
        logger.info(f"Updated paper: {paper.id}")
        return paper
    
    @staticmethod
    async def delete(paper_id: str) -> bool:
        """
        Delete a paper document.
        
        Args:
            paper_id: Paper document ID
            
        Returns:
            True if deleted, False if not found
        """
        paper = await PaperRepository.get_by_id(paper_id)
        if paper:
            await paper.delete()
            logger.info(f"Deleted paper: {paper_id}")
            return True
        return False
    
    @staticmethod
    async def count_by_status(status: PaperStatus) -> int:
        """
        Count papers by status.
        
        Args:
            status: Paper status to count
            
        Returns:
            Number of papers with this status
        """
        return await Paper.find(Paper.status == status).count()
    
    @staticmethod
    async def get_processing_papers() -> List[Paper]:
        """
        Get papers currently being processed (PARSING or INDEXING).
        
        Returns:
            List of papers in processing state
        """
        return await Paper.find(
            In(Paper.status, [PaperStatus.PARSING, PaperStatus.INDEXING])
        ).to_list()
