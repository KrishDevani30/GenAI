"""
Database connection management using Motor and Beanie ODM.
Handles MongoDB async connection lifecycle.
"""

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from beanie import init_beanie
from loguru import logger

from research_paper.config.settings import settings
from research_paper.models.paper import Paper
from research_paper.models.query_log import QueryLog


class Database:
    """MongoDB database connection manager."""
    
    client: AsyncIOMotorClient = None
    database: AsyncIOMotorDatabase = None
    
    @classmethod
    async def connect_db(cls):
        """Initialize database connection and Beanie ODM."""
        try:
            logger.info(f"Connecting to MongoDB: {settings.mongodb_uri[:50]}...")
            
            # Create async MongoDB client
            cls.client = AsyncIOMotorClient(
                settings.mongodb_uri,
                maxPoolSize=10,
                minPoolSize=1,
                serverSelectionTimeoutMS=5000,
            )
            
            # Test connection with ping
            await cls.client.admin.command('ping')
            logger.info("MongoDB ping successful")
            
            # Get database
            cls.database = cls.client[settings.mongodb_db_name]
            
            # Initialize Beanie with document models
            await init_beanie(
                database=cls.database,
                document_models=[Paper, QueryLog]
            )
            
            logger.info(f"✅ Successfully connected to MongoDB database: {settings.mongodb_db_name}")
            
        except Exception as e:
            logger.error(f"❌ Failed to connect to MongoDB: {str(e)}")
            logger.warning("⚠️  Server will start WITHOUT database connection")
            logger.warning("⚠️  Database-dependent features will be disabled")
            logger.warning("⚠️  Please fix MongoDB connection for full functionality")
            # Don't raise - allow app to start without database
    
    @classmethod
    async def close_db(cls):
        """Close database connection."""
        if cls.client:
            cls.client.close()
            logger.info("MongoDB connection closed")


async def get_db() -> AsyncIOMotorDatabase:
    """
    Dependency function to get database instance.
    
    Returns:
        AsyncIOMotorDatabase instance
    """
    return Database.database
