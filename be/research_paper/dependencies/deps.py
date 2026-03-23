"""
Dependency injection functions for FastAPI routes.
Provides reusable dependencies for services and database access.
"""

from typing import AsyncGenerator
from motor.motor_asyncio import AsyncIOMotorDatabase
from fastapi import Depends

from research_paper.config.database import get_db
from research_paper.services.paper_search import PaperSearchService
from research_paper.services.pdf_parser import PDFParserService
from research_paper.services.indexing import IndexingService
from research_paper.services.query_engine import QueryEngineService
from research_paper.services.summarizer import SummarizerService
from research_paper.services.comparator import ComparatorService
from research_paper.repositories.paper_repo import PaperRepository
from research_paper.repositories.query_repo import QueryRepository


# ============================================================================
# Database Dependencies
# ============================================================================

async def get_database() -> AsyncIOMotorDatabase:
    """
    Get database instance for dependency injection.
    
    Usage:
        @router.get("/endpoint")
        async def endpoint(db: AsyncIOMotorDatabase = Depends(get_database)):
            ...
    """
    return await get_db()


# ============================================================================
# Repository Dependencies
# ============================================================================

def get_paper_repository() -> PaperRepository:
    """Get PaperRepository instance."""
    return PaperRepository()


def get_query_repository() -> QueryRepository:
    """Get QueryRepository instance."""
    return QueryRepository()


# ============================================================================
# Service Dependencies
# ============================================================================

def get_paper_search_service() -> PaperSearchService:
    """Get PaperSearchService instance."""
    return PaperSearchService()


def get_pdf_parser_service() -> PDFParserService:
    """Get PDFParserService instance."""
    return PDFParserService()


def get_indexing_service() -> IndexingService:
    """Get IndexingService instance."""
    return IndexingService()


def get_query_engine_service() -> QueryEngineService:
    """Get QueryEngineService instance."""
    return QueryEngineService()


def get_summarizer_service() -> SummarizerService:
    """Get SummarizerService instance."""
    return SummarizerService()


def get_comparator_service() -> ComparatorService:
    """Get ComparatorService instance."""
    return ComparatorService()
