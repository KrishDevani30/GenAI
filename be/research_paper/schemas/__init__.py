"""Schemas package initialization."""

from research_paper.schemas.paper import (
    PaperUploadRequest,
    PaperIngestRequest,
    ArxivSearchRequest,
    PaperFilterRequest,
    PaperSummary,
    PaperDetail,
    PaperUploadResponse,
    ArxivSearchResponse,
    PaperListResponse,
    PaperDeleteResponse,
    APIResponse,
)
from research_paper.schemas.query import (
    QueryRequest,
    QueryHistoryRequest,
    QueryResponse,
    QueryHistoryResponse,
    QueryFeedbackRequest,
    QueryFeedbackResponse,
    SourceChunk,
)
from research_paper.schemas.summary import (
    SummaryRequest,
    SummaryResponse,
    StructuredSummary,
    SectionSummary,
    KeyFinding,
    MethodologySummary,
)
from research_paper.schemas.comparison import (
    ComparisonRequest,
    ComparisonResponse,
    PaperComparison,
    ComparisonTable,
)

__all__ = [
    # Paper schemas
    "PaperUploadRequest",
    "ArxivSearchRequest",
    "PaperFilterRequest",
    "PaperSummary",
    "PaperDetail",
    "PaperUploadResponse",
    "ArxivSearchResponse",
    "PaperListResponse",
    "PaperDeleteResponse",
    "APIResponse",
    # Query schemas
    "QueryRequest",
    "QueryHistoryRequest",
    "QueryResponse",
    "QueryHistoryResponse",
    "QueryFeedbackRequest",
    "QueryFeedbackResponse",
    "SourceChunk",
    # Summary schemas
    "SummaryRequest",
    "SummaryResponse",
    "StructuredSummary",
    "SectionSummary",
    "KeyFinding",
    "MethodologySummary",
    # Comparison schemas
    "ComparisonRequest",
    "ComparisonResponse",
    "PaperComparison",
    "ComparisonTable",
]
