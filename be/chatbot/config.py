from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    """Application settings and configuration."""
    
    # Model Configuration
    GROQ_MODEL: str = "llama-3.1-8b-instant"  # Groq LLM model
    LLM_TEMPERATURE: float = 0.1
    
    # Storage Paths
    DATA_DIR: Path = Path("./data")
    
    # Pinecone Configuration
    PINECONE_API_KEY: str
    PINECONE_ENVIRONMENT: str = "gcp-starter"
    PINECONE_INDEX: str = "college-chatbot"
    PINECONE_DIMENSION: int = 768  # Using sentence-transformers dimension
    PINECONE_METRIC: str = "cosine"
    
    # Groq API Configuration
    GROQ_API_KEY: str
    
    # Query Configuration
    SIMILARITY_TOP_K: int = 3
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 50
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()

# Ensure directories exist
settings.DATA_DIR.mkdir(exist_ok=True)
