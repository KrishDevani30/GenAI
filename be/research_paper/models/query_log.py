"""
QueryLog document model for MongoDB using Beanie ODM.
Stores user queries and their responses for history and analytics.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any

from beanie import Document, Indexed
from pydantic import Field


class QueryLog(Document):
    """
    Query history document model.
    Stores questions asked by users and the generated responses.
    """
    
    # Query Information
    question: Indexed(str)  # The user's question
    query_type: str = Field(default="general")  # "general", "paper_specific", "comparison"
    
    # Context Information
    paper_ids: List[str] = Field(default_factory=list)  # Papers queried against
    filters: Optional[Dict[str, Any]] = None  # Any metadata filters applied
    
    # Response Information
    answer: str  # Generated answer
    sources: List[Dict[str, Any]] = Field(default_factory=list)  # Source chunks with metadata
    confidence_score: Optional[float] = None  # 0.0 to 1.0
    
    # LLM Information
    llm_model: str  # e.g., "mixtral-8x7b-32768"
    tokens_used: Optional[int] = None
    response_time_ms: Optional[int] = None  # Time taken to generate response
    
    # User Information (for future multi-user support)
    user_id: Optional[str] = None
    session_id: Optional[str] = None
    
    # Feedback (for future improvement)
    user_rating: Optional[int] = None  # 1-5 stars
    user_feedback: Optional[str] = None
    
    # Timestamps
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    class Settings:
        """Beanie document settings."""
        name = "query_logs"  # MongoDB collection name
        indexes = [
            "created_at",  # Sort by date
            "user_id",  # Filter by user
            "paper_ids",  # Find queries for specific papers
        ]
    
    def __repr__(self) -> str:
        return f"<QueryLog(id={self.id}, question='{self.question[:50]}...')>"
    
    def __str__(self) -> str:
        return self.question
    
    async def add_feedback(self, rating: int, feedback: Optional[str] = None) -> None:
        """
        Add user feedback to the query.
        
        Args:
            rating: Rating from 1-5
            feedback: Optional text feedback
        """
        if not 1 <= rating <= 5:
            raise ValueError("Rating must be between 1 and 5")
        
        self.user_rating = rating
        self.user_feedback = feedback
        await self.save()
