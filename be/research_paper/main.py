"""
Main FastAPI application entry point.
Initializes the app, configures middleware, and registers routers.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from loguru import logger
import sys

import sys
import os
import certifi

# Set SSL Certificate file to certifi's bundle to fix Windows SSL issues
os.environ['SSL_CERT_FILE'] = certifi.where()

# Set cache directories to local .cache folder to avoid Windows path length issues
# Must be set before importing libraries that use HuggingFace/LlamaIndex
os.environ['HF_HOME'] = os.path.join(os.getcwd(), '.cache', 'hf')
os.environ['LLAMA_INDEX_CACHE_DIR'] = os.path.join(os.getcwd(), '.cache', 'llama_index')
os.makedirs(os.environ['HF_HOME'], exist_ok=True)
os.makedirs(os.environ['LLAMA_INDEX_CACHE_DIR'], exist_ok=True)

from research_paper.config.settings import settings
from research_paper.config.database import Database
from research_paper.middleware.error_handler import (
    http_exception_handler,
    validation_exception_handler,
    general_exception_handler,
)
from research_paper.routers import papers, queries, summaries, comparisons


# ============================================================================
# Logging Configuration
# ============================================================================

def configure_logging():
    """Configure loguru logger."""
    logger.remove()  # Remove default handler
    
    # Console handler
    logger.add(
        sys.stdout,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan> - <level>{message}</level>",
        level=settings.log_level,
        colorize=True,
    )
    
    # File handler
    logger.add(
        settings.log_file,
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function} - {message}",
        level=settings.log_level,
        rotation="10 MB",
        retention="1 week",
        compression="zip",
    )
    
    logger.info("Logging configured")


# ============================================================================
# Application Lifespan
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Handles startup and shutdown events.
    """
    # Startup
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    logger.info(f"Environment: {settings.environment}")
    
    # Configure logging
    configure_logging()
    
    # Connect to database
    await Database.connect_db()
    
    logger.info("Application startup complete")
    
    yield
    
    # Shutdown
    logger.info("Shutting down application")
    
    # Close database connection
    await Database.close_db()
    
    logger.info("Application shutdown complete")


# ============================================================================
# FastAPI Application
# ============================================================================

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="A production-grade API for research paper management, indexing, and intelligent querying using LlamaIndex and Pinecone.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)


# ============================================================================
# Middleware
# ============================================================================

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=settings.cors_allow_methods,
    allow_headers=settings.cors_allow_headers,
)


# ============================================================================
# Exception Handlers
# ============================================================================

app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, general_exception_handler)


# ============================================================================
# Routers
# ============================================================================

# API v1 prefix
api_v1_prefix = settings.api_v1_prefix

# Register routers
app.include_router(papers.router, prefix=api_v1_prefix)
app.include_router(queries.router, prefix=api_v1_prefix)
app.include_router(summaries.router, prefix=api_v1_prefix)
app.include_router(comparisons.router, prefix=api_v1_prefix)


# ============================================================================
# Health Check Endpoint
# ============================================================================

@app.get("/health", tags=["health"])
async def health_check():
    """
    Health check endpoint.
    Returns application status and version.
    """
    from research_paper.schemas.paper import APIResponse
    
    return APIResponse.success_response(
        data={
            "app_name": settings.app_name,
            "version": settings.app_version,
            "environment": settings.environment,
            "status": "healthy",
            "llm_model": settings.groq_model, 
        },
        message="Application is running"
    )


@app.get("/", tags=["root"])
async def root():
    """
    Root endpoint.
    Provides basic API information.
    """
    from research_paper.schemas.paper import APIResponse
    
    return APIResponse.success_response(
        data={
            "app_name": settings.app_name,
            "version": settings.app_version,
            "docs_url": "/docs",
            "redoc_url": "/redoc",
        },
        message=f"Welcome to {settings.app_name}"
    )


# ============================================================================
# Run Application
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "research_paper.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
        log_level=settings.log_level.lower(),
    )
