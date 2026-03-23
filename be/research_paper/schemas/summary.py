"""
Pydantic schemas for summary-related API requests and responses.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


# ============================================================================
# Request Schemas
# ============================================================================

class SummaryRequest(BaseModel):
    """Request schema for generating paper summaries."""
    
    include_sections: bool = Field(
        default=True,
        description="Include section-by-section breakdown"
    )
    include_key_findings: bool = Field(
        default=True,
        description="Extract key findings and contributions"
    )
    include_methodology: bool = Field(
        default=True,
        description="Summarize methodology/approach"
    )
    max_length: int = Field(
        default=500,
        ge=100,
        le=2000,
        description="Maximum length of summary in words"
    )


# ============================================================================
# Response Schemas
# ============================================================================

class SectionSummary(BaseModel):
    """Schema for a single section summary."""
    
    section_name: str
    summary: str
    key_points: List[str]


class KeyFinding(BaseModel):
    """Schema for a key finding or contribution."""
    
    finding: str
    importance: str  # "high", "medium", "low"
    supporting_evidence: Optional[str] = None


class MethodologySummary(BaseModel):
    """Schema for methodology summary."""
    
    approach: str
    datasets: List[str]
    metrics: List[str]
    limitations: Optional[str] = None


class StructuredSummary(BaseModel):
    """Complete structured summary of a paper."""
    
    paper_id: str
    paper_title: str
    
    # Core Summary
    abstract_summary: str
    main_contribution: str
    
    # Detailed Sections
    sections: Optional[List[SectionSummary]] = None
    key_findings: Optional[List[KeyFinding]] = None
    methodology: Optional[MethodologySummary] = None
    
    # Metadata
    total_pages: Optional[int] = None
    total_words: Optional[int] = None
    generated_at: datetime
    cached: bool = Field(
        default=False,
        description="Whether this summary was retrieved from cache"
    )


class SummaryResponse(BaseModel):
    """Response schema for summary generation."""
    
    summary: StructuredSummary
    message: str = "Summary generated successfully"
