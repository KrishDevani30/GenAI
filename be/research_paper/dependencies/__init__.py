"""Dependencies package initialization."""

from research_paper.dependencies.deps import (
    get_database,
    get_paper_repository,
    get_query_repository,
    get_paper_search_service,
    get_pdf_parser_service,
    get_indexing_service,
    get_query_engine_service,
    get_summarizer_service,
    get_comparator_service,
)

__all__ = [
    "get_database",
    "get_paper_repository",
    "get_query_repository",
    "get_paper_search_service",
    "get_pdf_parser_service",
    "get_indexing_service",
    "get_query_engine_service",
    "get_summarizer_service",
    "get_comparator_service",
]
