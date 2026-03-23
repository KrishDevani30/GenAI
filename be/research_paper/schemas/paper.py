"""
Pydantic schemas for paper-related API requests and responses.
All schemas use Pydantic V2 for validation.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, HttpUrl, field_validator

from research_paper.models.paper import PaperStatus, PaperSource


# ============================================================================
# Request Schemas
# ============================================================================

from typing import Annotated
from pydantic import BeforeValidator

# Custom type to handle ObjectId -> str conversion
PyObjectId = Annotated[str, BeforeValidator(str)]

class PaperUploadRequest(BaseModel):
    """Request schema for uploading papers (multipart/form-data)."""
    # Files are handled separately via UploadFile
    # This schema is for any additional metadata
    pass


class PaperIngestRequest(BaseModel):
    """Request schema for ingesting papers directly from ArXiv."""
    
    arxiv_id: str = Field(
        ...,
        min_length=5,
        max_length=20,
        description="ArXiv ID of the paper to ingest (e.g., '1706.03762')"
    )


class ArxivSearchRequest(BaseModel):
    """Request schema for searching and downloading papers from ArXiv."""
    
    query: str = Field(
        ...,
        min_length=3,
        max_length=500,
        description="Search query for ArXiv (e.g., 'attention mechanisms in transformers')"
    )
    max_results: int = Field(
        default=5,
        ge=1,
        le=20,
        description="Maximum number of papers to download"
    )
    sort_by: str = Field(
        default="relevance",
        description="Sort order: 'relevance', 'lastUpdatedDate', or 'submittedDate'"
    )
    
    @field_validator("sort_by")
    @classmethod
    def validate_sort_by(cls, v: str) -> str:
        """Validate sort_by field."""
        allowed = ["relevance", "lastUpdatedDate", "submittedDate"]
        if v not in allowed:
            raise ValueError(f"sort_by must be one of {allowed}")
        return v


class PaperFilterRequest(BaseModel):
    """Request schema for filtering papers."""
    
    status: Optional[PaperStatus] = None
    source: Optional[PaperSource] = None
    search_query: Optional[str] = Field(None, max_length=200)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    limit: int = Field(default=50, ge=1, le=100)
    skip: int = Field(default=0, ge=0)


# ============================================================================
# Response Schemas
# ============================================================================

class PaperBase(BaseModel):
    """Base schema with common paper fields."""
    
    title: str
    authors: List[str]
    abstract: Optional[str] = None
    publication_date: Optional[datetime] = None
    source: PaperSource
    arxiv_id: Optional[str] = None
    arxiv_url: Optional[HttpUrl] = None
    doi: Optional[str] = None


class PaperSummary(PaperBase):
    """Summary schema for listing papers (lightweight)."""
    
    id: PyObjectId
    status: PaperStatus
    file_size_bytes: int
    created_at: datetime
    
    model_config = {"from_attributes": True}


class PaperDetail(PaperBase):
    """Detailed schema for single paper retrieval."""
    
    id: PyObjectId
    status: PaperStatus
    processing_error: Optional[str] = None
    file_path: str
    file_size_bytes: int
    file_hash: str
    pinecone_namespace: Optional[str] = None
    num_chunks: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    indexed_at: Optional[datetime] = None
    
    model_config = {"from_attributes": True}


class PaperUploadResponse(BaseModel):
    """Response schema for paper upload."""
    
    paper_id: str
    title: str
    status: PaperStatus
    message: str = "Paper uploaded successfully. Processing in background."


class ArxivSearchResponse(BaseModel):
    """Response schema for ArXiv search."""
    
    papers_found: int
    papers_downloaded: List[PaperSummary]
    message: str


class PaperListResponse(BaseModel):
    """Response schema for listing papers."""
    
    total: int
    papers: List[PaperSummary]
    limit: int
    skip: int


class PaperDeleteResponse(BaseModel):
    """Response schema for paper deletion."""
    
    paper_id: str
    title: str
    message: str = "Paper deleted successfully"


# ============================================================================
# Standardized API Response Wrapper
# ============================================================================

class APIResponse(BaseModel):
    """
    Standardized API response format.
    All endpoints should return this structure.
    """
    
    success: bool
    data: Optional[Any] = None
    message: str
    errors: Optional[List[str]] = None
    
    @classmethod
    def success_response(
        cls,
        data: Any,
        message: str = "Operation successful"
    ) -> "APIResponse":
        """Create a success response."""
        return cls(
            success=True,
            data=data,
            message=message,
            errors=None
        )
    
    @classmethod
    def error_response(
        cls,
        message: str,
        errors: Optional[List[str]] = None
    ) -> "APIResponse":
        """Create an error response."""
        return cls(
            success=False,
            data=None,
            message=message,
            errors=errors or []
        )
