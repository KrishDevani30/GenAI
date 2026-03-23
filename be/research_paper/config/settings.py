"""
Application configuration using Pydantic Settings.
All environment variables are loaded and validated here.
"""

from typing import List
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    Uses Pydantic V2 for validation and type safety.
    """
    
    # Application Settings
    app_name: str = Field(default="Research Paper Summarizer API", alias="APP_NAME")
    app_version: str = Field(default="1.0.0", alias="APP_VERSION")
    debug: bool = Field(default=False, alias="DEBUG")
    environment: str = Field(default="production", alias="ENVIRONMENT")
    api_v1_prefix: str = Field(default="/api/v1", alias="API_V1_PREFIX")
    
    # Server Configuration
    host: str = Field(default="0.0.0.0", alias="HOST")
    port: int = Field(default=8000, alias="PORT")
    reload: bool = Field(default=False, alias="RELOAD")
    
    # MongoDB Configuration
    mongodb_uri: str = Field(..., alias="MONGODB_URI")  # Required
    mongodb_db_name: str = Field(default="research_papers_db", alias="MONGODB_DB_NAME")
    
    # Pinecone Configuration
    pinecone_api_key: str = Field(..., alias="PINECONE_API_KEY")  # Required
    pinecone_environment: str = Field(..., alias="PINECONE_ENVIRONMENT")  # Required
    pinecone_index_name: str = Field(default="research-papers", alias="PINECONE_INDEX_NAME")

    
    # Groq Configuration (for LLM inference)
    groq_api_key: str = Field(..., alias="GROQ_API_KEY")  # Required
    groq_model: str = Field(default="llama-3.3-70b-versatile", alias="GROQ_MODEL")
    
    # LlamaParse Configuration
    llama_cloud_api_key: str = Field(..., alias="LLAMA_CLOUD_API_KEY")  # Required
    
    # Redis Configuration (for Celery)
    redis_url: str = Field(default="redis://localhost:6379/0", alias="REDIS_URL")
    
    # JWT Authentication
    secret_key: str = Field(..., alias="SECRET_KEY")  # Required
    algorithm: str = Field(default="HS256", alias="ALGORITHM")
    access_token_expire_minutes: int = Field(default=30, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    
    # File Upload Settings
    max_file_size_mb: int = Field(default=50, alias="MAX_FILE_SIZE_MB")
    allowed_extensions: List[str] = Field(default=["pdf"], alias="ALLOWED_EXTENSIONS")
    upload_dir: str = Field(default="./uploads", alias="UPLOAD_DIR")
    
    # ArXiv API Settings
    arxiv_rate_limit_seconds: int = Field(default=3, alias="ARXIV_RATE_LIMIT_SECONDS")
    arxiv_max_results: int = Field(default=10, alias="ARXIV_MAX_RESULTS")
    
    # LlamaIndex Settings
    chunk_size: int = Field(default=1024, alias="CHUNK_SIZE")
    chunk_overlap: int = Field(default=128, alias="CHUNK_OVERLAP")
    # HuggingFace Embeddings (Local, Free, No API Key Required)
    embedding_model: str = Field(default="sentence-transformers/all-MiniLM-L6-v2", alias="EMBEDDING_MODEL")
    embedding_dimension: int = Field(default=384, alias="EMBEDDING_DIMENSION")  # 384 for all-MiniLM-L6-v2
    
    # CORS Settings
    cors_origins: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:8000"],
        alias="CORS_ORIGINS"
    )
    cors_allow_credentials: bool = Field(default=True, alias="CORS_ALLOW_CREDENTIALS")
    cors_allow_methods: List[str] = Field(default=["*"], alias="CORS_ALLOW_METHODS")
    cors_allow_headers: List[str] = Field(default=["*"], alias="CORS_ALLOW_HEADERS")
    
    # Logging
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_file: str = Field(default="app.log", alias="LOG_FILE")
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"  # Ignore extra fields in .env
    )
    
    @field_validator("mongodb_uri")
    @classmethod
    def validate_mongodb_uri(cls, v: str) -> str:
        """Validate MongoDB URI format."""
        if not v.startswith(("mongodb://", "mongodb+srv://")):
            raise ValueError("MongoDB URI must start with 'mongodb://' or 'mongodb+srv://'")
        return v
    
    @field_validator("max_file_size_mb")
    @classmethod
    def validate_max_file_size(cls, v: int) -> int:
        """Ensure max file size is reasonable (1-100 MB)."""
        if not 1 <= v <= 100:
            raise ValueError("Max file size must be between 1 and 100 MB")
        return v
    
    @field_validator("chunk_size", "chunk_overlap")
    @classmethod
    def validate_chunk_settings(cls, v: int) -> int:
        """Ensure chunk settings are positive."""
        if v <= 0:
            raise ValueError("Chunk size and overlap must be positive")
        return v
    
    @property
    def max_file_size_bytes(self) -> int:
        """Convert max file size from MB to bytes."""
        return self.max_file_size_mb * 1024 * 1024


# Global settings instance
# This will be imported throughout the application
settings = Settings()
