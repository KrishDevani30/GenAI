"""
Queries router - handles question answering and query history.
"""

import time
from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger

from research_paper.schemas.query import (
    QueryRequest,
    QueryHistoryRequest,
    QueryResponse,
    QueryHistoryResponse,
    QueryFeedbackRequest,
    QueryFeedbackResponse,
)
from research_paper.schemas.paper import APIResponse
from research_paper.repositories.query_repo import QueryRepository
from research_paper.services.query_engine import QueryEngineService
from research_paper.dependencies.deps import (
    get_query_repository,
    get_query_engine_service,
)
from research_paper.config.settings import settings

router = APIRouter(prefix="/query", tags=["queries"])


@router.post("", response_model=APIResponse)
async def ask_question(
    request: QueryRequest,
    repo: QueryRepository = Depends(get_query_repository),
    query_engine: QueryEngineService = Depends(get_query_engine_service),
):
    """
    Ask a question about indexed papers.
    
    Returns an answer with source citations.
    """
    try:
        # Execute query
        result = await query_engine.query(
            question=request.question,
            paper_ids=request.paper_ids,
            max_sources=request.max_sources,
            temperature=request.temperature,
            chat_history=request.chat_history
        )
        
        # Save query log
        query_log = await repo.create({
            "question": request.question,
            "query_type": "paper_specific" if request.paper_ids else "general",
            "paper_ids": request.paper_ids or [],
            "answer": result["answer"],
            "sources": [s.model_dump() for s in result["sources"]],
            "confidence_score": result["confidence_score"],
            "llm_model": settings.groq_model,
            "response_time_ms": result["response_time_ms"],
        })
        
        # Prepare response
        from datetime import datetime
        response_data = QueryResponse(
            query_id=str(query_log.id),
            question=request.question,
            answer=result["answer"],
            sources=result["sources"],
            confidence_score=result["confidence_score"],
            llm_model="mixtral-8x7b-32768",
            response_time_ms=result["response_time_ms"],
            created_at=datetime.utcnow()
        )
        
        return APIResponse.success_response(
            data=response_data.model_dump(),
            message="Query executed successfully"
        )
        
    except Exception as e:
        logger.error(f"Query failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Query execution failed: {str(e)}"
        )


@router.get("/history", response_model=APIResponse)
async def get_query_history(
    paper_id: str = None,
    limit: int = 50,
    skip: int = 0,
    repo: QueryRepository = Depends(get_query_repository),
):
    """
    Get query history with optional filtering by paper.
    """
    queries, total = await repo.list_queries(
        paper_id=paper_id,
        limit=limit,
        skip=skip
    )
    
    from research_paper.schemas.query import QueryHistoryItem
    query_items = [QueryHistoryItem.model_validate(q) for q in queries]
    
    response_data = QueryHistoryResponse(
        total=total,
        queries=query_items,
        limit=limit,
        skip=skip
    )
    
    return APIResponse.success_response(
        data=response_data.model_dump(),
        message=f"Retrieved {len(queries)} queries"
    )


@router.post("/{query_id}/feedback", response_model=APIResponse)
async def submit_feedback(
    query_id: str,
    request: QueryFeedbackRequest,
    repo: QueryRepository = Depends(get_query_repository),
):
    """
    Submit feedback (rating and comments) for a query.
    """
    query_log = await repo.get_by_id(query_id)
    
    if not query_log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Query {query_id} not found"
        )
    
    # Add feedback
    await query_log.add_feedback(
        rating=request.rating,
        feedback=request.feedback
    )
    
    response_data = QueryFeedbackResponse(
        query_id=query_id
    )
    
    return APIResponse.success_response(
        data=response_data.model_dump(),
        message="Feedback submitted successfully"
    )
