"""
Summaries router - handles paper summary generation.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger

from research_paper.schemas.summary import SummaryRequest, SummaryResponse
from research_paper.schemas.paper import APIResponse
from research_paper.repositories.paper_repo import PaperRepository
from research_paper.services.summarizer import SummarizerService
from research_paper.dependencies.deps import (
    get_paper_repository,
    get_summarizer_service,
)

router = APIRouter(prefix="/papers", tags=["summaries"])


@router.get("/{paper_id}/summary", response_model=APIResponse)
async def get_paper_summary(
    paper_id: str,
    include_sections: bool = True,
    include_key_findings: bool = True,
    include_methodology: bool = True,
    max_length: int = 500,
    repo: PaperRepository = Depends(get_paper_repository),
    summarizer: SummarizerService = Depends(get_summarizer_service),
):
    """
    Generate or retrieve a structured summary for a paper.
    
    Summaries are cached after first generation.
    """
    # Get paper
    paper = await repo.get_by_id(paper_id)
    
    if not paper:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paper {paper_id} not found"
        )
    
    # Check if paper is ready
    if not paper.is_ready():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Paper is not ready yet. Current status: {paper.status}"
        )
    
    try:
        # Generate summary
        summary = await summarizer.generate_summary(
            paper=paper,
            include_sections=include_sections,
            include_key_findings=include_key_findings,
            include_methodology=include_methodology,
            max_length=max_length
        )
        
        response_data = SummaryResponse(
            summary=summary,
            message="Summary generated successfully" if not summary.cached else "Summary retrieved from cache"
        )
        
        return APIResponse.success_response(
            data=response_data.model_dump(),
            message=response_data.message
        )
        
    except Exception as e:
        logger.error(f"Summary generation failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Summary generation failed: {str(e)}"
        )
