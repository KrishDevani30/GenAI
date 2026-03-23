"""
Pydantic schemas for query-related API requests and responses.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


# ============================================================================
# Request Schemas
# ============================================================================

class QueryRequest(BaseModel):
    """Request schema for asking questions about papers."""
    
    question: str = Field(
        ...,
        min_length=5,
        max_length=1000,
        description="Question to ask about the papers"
    )
    paper_ids: Optional[List[str]] = Field(
        default=None,
        description="Specific paper IDs to query against. If None, queries all papers."
    )
    max_sources: int = Field(
        default=5,
        ge=1,
        le=20,
        description="Maximum number of source chunks to return"
    )
    temperature: float = Field(
        default=0.7,
        ge=0.0,
        le=2.0,
        description="LLM temperature for response generation"
    )
    chat_history: Optional[List[Dict[str, str]]] = Field(
        default=None,
        description="Previous conversation turns as list of {role, content} dicts"
    )


class QueryHistoryRequest(BaseModel):
    """Request schema for retrieving query history."""
    
    paper_id: Optional[str] = Field(
        default=None,
        description="Filter by specific paper ID"
    )
    limit: int = Field(default=50, ge=1, le=100)
    skip: int = Field(default=0, ge=0)


# ============================================================================
# Response Schemas
# ============================================================================

class SourceChunk(BaseModel):
    """Schema for a source chunk referenced in the answer."""
    
    paper_id: str
    paper_title: str
    chunk_text: str
    section_name: Optional[str] = None
    page_number: Optional[int] = None
    relevance_score: float = Field(ge=0.0, le=1.0)


class QueryResponse(BaseModel):
    """Response schema for query answering."""
    
    query_id: str
    question: str
    answer: str
    sources: List[SourceChunk]
    confidence_score: Optional[float] = None
    llm_model: str
    response_time_ms: int
    created_at: datetime


class QueryHistoryItem(BaseModel):
    """Schema for a single query history item."""
    
    id: str
    question: str
    answer: str
    paper_ids: List[str]
    llm_model: str
    user_rating: Optional[int] = None
    created_at: datetime
    
    model_config = {"from_attributes": True}


class QueryHistoryResponse(BaseModel):
    """Response schema for query history listing."""
    
    total: int
    queries: List[QueryHistoryItem]
    limit: int
    skip: int


class QueryFeedbackRequest(BaseModel):
    """Request schema for adding feedback to a query."""
    
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 to 5 stars")
    feedback: Optional[str] = Field(None, max_length=1000)


class QueryFeedbackResponse(BaseModel):
    """Response schema for feedback submission."""
    
    query_id: str
    message: str = "Feedback submitted successfully"
