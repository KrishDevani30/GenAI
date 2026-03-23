"""
Comparisons router - handles multi-paper comparison.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger

from research_paper.schemas.comparison import ComparisonRequest, ComparisonResponse
from research_paper.schemas.paper import APIResponse
from research_paper.repositories.paper_repo import PaperRepository
from research_paper.services.comparator import ComparatorService
from research_paper.dependencies.deps import (
    get_paper_repository,
    get_comparator_service,
)

router = APIRouter(prefix="/papers", tags=["comparisons"])


@router.post("/compare", response_model=APIResponse)
async def compare_papers(
    request: ComparisonRequest,
    repo: PaperRepository = Depends(get_paper_repository),
    comparator: ComparatorService = Depends(get_comparator_service),
):
    """
    Compare multiple papers across specified aspects.
    
    Generates a structured comparison with tables and summaries.
    """
    # Get papers
    papers = await repo.get_by_ids(request.paper_ids)
    
    if len(papers) != len(request.paper_ids):
        found_ids = {str(p.id) for p in papers}
        missing_ids = set(request.paper_ids) - found_ids
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Papers not found: {', '.join(missing_ids)}"
        )
    
    # Check if all papers are ready
    not_ready = [p for p in papers if not p.is_ready()]
    if not_ready:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Some papers are not ready: {', '.join([p.title for p in not_ready])}"
        )
    
    try:
        # Generate comparison
        comparison = await comparator.compare_papers(
            papers=papers,
            aspects=request.comparison_aspects,
            include_table=request.include_table
        )
        
        response_data = ComparisonResponse(
            comparison=comparison
        )
        
        return APIResponse.success_response(
            data=response_data.model_dump(),
            message=f"Successfully compared {len(papers)} papers"
        )
        
    except Exception as e:
        logger.error(f"Comparison failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Comparison failed: {str(e)}"
        )
