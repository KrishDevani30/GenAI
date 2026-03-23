"""
Paper document model for MongoDB using Beanie ODM.
Stores metadata about research papers and their processing status.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from enum import Enum

from beanie import Document, Indexed
from pydantic import Field, HttpUrl


class PaperStatus(str, Enum):
    """Status of paper processing pipeline."""
    UPLOADED = "uploaded"  # File uploaded, not yet parsed
    PARSING = "parsing"  # Currently being parsed by LlamaParse
    INDEXING = "indexing"  # Currently being indexed to Pinecone
    READY = "ready"  # Fully processed and queryable
    FAILED = "failed"  # Processing failed


class PaperSource(str, Enum):
    """Source of the paper."""
    UPLOAD = "upload"  # Manually uploaded PDF
    ARXIV = "arxiv"  # Downloaded from ArXiv


class Paper(Document):
    """
    Research paper document model.
    Stores paper metadata, processing status, and references to vector embeddings.
    """
    
    # Core Metadata
    title: Indexed(str)  # Indexed for search
    authors: List[str] = Field(default_factory=list)
    abstract: Optional[str] = None
    publication_date: Optional[datetime] = None
    
    # Source Information
    source: PaperSource
    arxiv_id: Optional[str] = None  # e.g., "2301.12345"
    arxiv_url: Optional[HttpUrl] = None
    doi: Optional[str] = None
    
    # File Information
    file_path: str  # Local path to PDF file
    file_size_bytes: int
    file_hash: str  # MD5 hash for deduplication
    
    # Processing Status
    status: PaperStatus = Field(default=PaperStatus.UPLOADED)
    processing_error: Optional[str] = None  # Error message if status is FAILED
    
    # Vector Store Information
    pinecone_namespace: Optional[str] = None  # e.g., "paper_{paper_id}"
    num_chunks: Optional[int] = None  # Number of text chunks indexed
    
    # Extracted Content (cached for quick access)
    full_text: Optional[str] = None  # Full extracted text
    sections: Optional[Dict[str, str]] = None  # {"Introduction": "...", "Methods": "..."}
    
    # Summary Cache (to avoid regenerating)
    cached_summary: Optional[Dict[str, Any]] = None  # Structured summary JSON
    summary_generated_at: Optional[datetime] = None
    
    # Timestamps
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    indexed_at: Optional[datetime] = None  # When indexing completed
    
    class Settings:
        """Beanie document settings."""
        name = "papers"  # MongoDB collection name
        indexes = [
            "title",  # Text search on title
            "arxiv_id",  # Unique lookup
            "file_hash",  # Deduplication
            "status",  # Filter by status
            "created_at",  # Sort by date
        ]
    
    def __repr__(self) -> str:
        return f"<Paper(id={self.id}, title='{self.title[:50]}...', status={self.status})>"
    
    def __str__(self) -> str:
        return self.title
    
    async def mark_as_parsing(self) -> None:
        """Update status to PARSING."""
        self.status = PaperStatus.PARSING
        self.updated_at = datetime.utcnow()
        await self.save()
    
    async def mark_as_indexing(self) -> None:
        """Update status to INDEXING."""
        self.status = PaperStatus.INDEXING
        self.updated_at = datetime.utcnow()
        await self.save()
    
    async def mark_as_ready(self, namespace: str, num_chunks: int) -> None:
        """
        Mark paper as fully processed and ready for queries.
        
        Args:
            namespace: Pinecone namespace where embeddings are stored
            num_chunks: Number of text chunks indexed
        """
        self.status = PaperStatus.READY
        self.pinecone_namespace = namespace
        self.num_chunks = num_chunks
        self.indexed_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        await self.save()
    
    async def mark_as_failed(self, error_message: str) -> None:
        """
        Mark paper processing as failed.
        
        Args:
            error_message: Description of what went wrong
        """
        self.status = PaperStatus.FAILED
        self.processing_error = error_message
        self.updated_at = datetime.utcnow()
        await self.save()
    
    def is_ready(self) -> bool:
        """Check if paper is fully processed and queryable."""
        return self.status == PaperStatus.READY
