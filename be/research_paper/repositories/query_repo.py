"""
Repository for QueryLog database operations.
Implements data access layer for query history.
"""

from typing import List, Optional
from datetime import datetime
from beanie import PydanticObjectId

from research_paper.models.query_log import QueryLog
from loguru import logger


class QueryRepository:
    """
    Repository for QueryLog CRUD operations.
    Encapsulates all database queries for query logs.
    """
    
    @staticmethod
    async def create(query_data: dict) -> QueryLog:
        """
        Create a new query log entry.
        
        Args:
            query_data: Dictionary with query log fields
            
        Returns:
            Created QueryLog document
        """
        query_log = QueryLog(**query_data)
        await query_log.insert()
        logger.info(f"Created query log: {query_log.id}")
        return query_log
    
    @staticmethod
    async def get_by_id(query_id: str) -> Optional[QueryLog]:
        """
        Retrieve a query log by ID.
        
        Args:
            query_id: QueryLog document ID
            
        Returns:
            QueryLog document or None if not found
        """
        try:
            return await QueryLog.get(PydanticObjectId(query_id))
        except Exception as e:
            logger.error(f"Error retrieving query {query_id}: {str(e)}")
            return None
    
    @staticmethod
    async def list_queries(
        paper_id: Optional[str] = None,
        user_id: Optional[str] = None,
        limit: int = 50,
        skip: int = 0
    ) -> tuple[List[QueryLog], int]:
        """
        List query logs with optional filtering.
        
        Args:
            paper_id: Filter by specific paper ID
            user_id: Filter by user ID
            limit: Maximum number of results
            skip: Number of results to skip (pagination)
            
        Returns:
            Tuple of (list of query logs, total count)
        """
        # Build query
        query = {}
        
        if paper_id:
            query["paper_ids"] = paper_id  # MongoDB array contains
        
        if user_id:
            query["user_id"] = user_id
        
        # Execute query with sorting by created_at descending
        queries = await QueryLog.find(query).sort("-created_at").skip(skip).limit(limit).to_list()
        total = await QueryLog.find(query).count()
        
        return queries, total
    
    @staticmethod
    async def get_recent_queries(limit: int = 10) -> List[QueryLog]:
        """
        Get most recent queries across all papers.
        
        Args:
            limit: Maximum number of queries to return
            
        Returns:
            List of recent QueryLog documents
        """
        return await QueryLog.find().sort("-created_at").limit(limit).to_list()
    
    @staticmethod
    async def update(query_log: QueryLog) -> QueryLog:
        """
        Update an existing query log (e.g., to add feedback).
        
        Args:
            query_log: QueryLog document with updated fields
            
        Returns:
            Updated QueryLog document
        """
        await query_log.save()
        logger.info(f"Updated query log: {query_log.id}")
        return query_log
    
    @staticmethod
    async def get_queries_for_papers(paper_ids: List[str]) -> List[QueryLog]:
        """
        Get all queries that involved specific papers.
        
        Args:
            paper_ids: List of paper IDs
            
        Returns:
            List of QueryLog documents
        """
        return await QueryLog.find(
            {"paper_ids": {"$in": paper_ids}}
        ).sort("-created_at").to_list()
    
    @staticmethod
    async def get_average_response_time() -> float:
        """
        Calculate average response time across all queries.
        
        Returns:
            Average response time in milliseconds
        """
        pipeline = [
            {"$group": {"_id": None, "avg_time": {"$avg": "$response_time_ms"}}}
        ]
        result = await QueryLog.aggregate(pipeline).to_list()
        
        if result and result[0].get("avg_time"):
            return result[0]["avg_time"]
        return 0.0
    
    @staticmethod
    async def get_queries_with_low_confidence(threshold: float = 0.5) -> List[QueryLog]:
        """
        Get queries with confidence score below threshold.
        Useful for identifying queries that need improvement.
        
        Args:
            threshold: Confidence threshold (0.0 to 1.0)
            
        Returns:
            List of low-confidence queries
        """
        return await QueryLog.find(
            {"confidence_score": {"$lt": threshold}}
        ).sort("-created_at").to_list()
    
    @staticmethod
    async def delete(query_id: str) -> bool:
        """
        Delete a query log entry.
        
        Args:
            query_id: QueryLog document ID
            
        Returns:
            True if deleted, False if not found
        """
        query_log = await QueryRepository.get_by_id(query_id)
        if query_log:
            await query_log.delete()
            logger.info(f"Deleted query log: {query_id}")
            return True
        return False
