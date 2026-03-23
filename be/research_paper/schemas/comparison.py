"""
Pydantic schemas for paper comparison API requests and responses.
"""

from datetime import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field, field_validator


# ============================================================================
# Request Schemas
# ============================================================================

class ComparisonRequest(BaseModel):
    """Request schema for comparing multiple papers."""
    
    paper_ids: List[str] = Field(
        ...,
        min_length=2,
        max_length=5,
        description="Paper IDs to compare (2-5 papers)"
    )
    comparison_aspects: List[str] = Field(
        default=[
            "methodology",
            "results",
            "datasets",
            "contributions",
            "limitations"
        ],
        description="Aspects to compare across papers"
    )
    include_table: bool = Field(
        default=True,
        description="Generate comparison table"
    )
    
    @field_validator("paper_ids")
    @classmethod
    def validate_paper_count(cls, v: List[str]) -> List[str]:
        """Ensure 2-5 papers for meaningful comparison."""
        if not 2 <= len(v) <= 5:
            raise ValueError("Must compare between 2 and 5 papers")
        if len(v) != len(set(v)):
            raise ValueError("Duplicate paper IDs not allowed")
        return v


# ============================================================================
# Response Schemas
# ============================================================================

class PaperComparisonItem(BaseModel):
    """Schema for a single paper in comparison."""
    
    paper_id: str
    title: str
    authors: List[str]
    publication_date: Optional[datetime] = None


class ComparisonAspect(BaseModel):
    """Schema for comparing papers on a specific aspect."""
    
    aspect_name: str
    comparisons: Dict[str, str]  # {paper_id: description}
    summary: str  # Overall comparison summary for this aspect


class ComparisonTableRow(BaseModel):
    """Schema for a single row in comparison table."""
    
    aspect: str
    values: Dict[str, str]  # {paper_id: value}


class ComparisonTable(BaseModel):
    """Schema for structured comparison table."""
    
    headers: List[str]  # Paper titles
    rows: List[ComparisonTableRow]


class PaperComparison(BaseModel):
    """Complete comparison result."""
    
    papers: List[PaperComparisonItem]
    aspects: List[ComparisonAspect]
    table: Optional[ComparisonTable] = None
    overall_summary: str
    key_differences: List[str]
    key_similarities: List[str]
    generated_at: datetime


class ComparisonResponse(BaseModel):
    """Response schema for paper comparison."""
    
    comparison: PaperComparison
    message: str = "Comparison generated successfully"
