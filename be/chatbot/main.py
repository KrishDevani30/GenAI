from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from typing import List, Dict, Any
import shutil
from chatbot.config import settings
from chatbot.engine import get_engine


app = FastAPI(
    title="College Info Chatbot API",
    description="RAG-based Q&A system for college documents",
    version="1.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    """Request model for querying the chatbot."""
    question: str
    chat_history: List[Dict[str, str]] = []


class QueryResponse(BaseModel):
    """Response model for query results."""
    answer: str
    sources: List[Dict[str, Any]]


class UploadResponse(BaseModel):
    """Response model for file upload."""
    status: str
    message: str
    file_name: str
    chunks_processed: int = 0


@app.on_event("startup")
async def startup_event():
    """Initialize the RAG engine on startup."""
    print("Initializing RAG engine...")
    get_engine()
    print("RAG engine ready!")


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "College Info Chatbot API",
        "version": "1.0.0",
        "endpoints": {
            "upload": "/upload - POST - Upload PDF documents",
            "query": "/query - POST - Ask questions about uploaded documents",
            "health": "/health - GET - Check API health",
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "data_dir": str(settings.DATA_DIR),
        "pinecone_index": settings.PINECONE_INDEX,
        "groq_model": settings.GROQ_MODEL,
    }


@app.post("/upload", response_model=UploadResponse)
async def upload_pdf(file: UploadFile = File(...)):
    """
    Upload and index a PDF file.
    
    Args:
        file: PDF file to upload
        
    Returns:
        Upload status and processing information
    """
    try:
        # Validate file type
        if not (file.filename.endswith('.pdf') or file.filename.endswith('.docx')):
            raise HTTPException(
                status_code=400,
                detail="Only PDF and DOCX files are supported"
            )
        
        # Save uploaded file
        file_path = settings.DATA_DIR / file.filename
        
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        print(f"File saved: {file_path}")
        
        # Process and index the PDF
        engine = get_engine()
        result = engine.process_pdf(file_path)
        
        if result["status"] == "error":
            raise HTTPException(
                status_code=500,
                detail=result["message"]
            )
        
        return UploadResponse(
            status="success",
            message=result["message"],
            file_name=result["file_name"],
            chunks_processed=result.get("chunks_processed", 0),
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Upload error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing file: {str(e)}"
        )
    finally:
        await file.close()


@app.post("/query", response_model=QueryResponse)
async def query_chatbot(request: QueryRequest):
    """
    Query the chatbot with a question.
    
    Args:
        request: Query request with question
        
    Returns:
        Answer with source citations
    """
    try:
        if not request.question or not request.question.strip():
            raise HTTPException(
                status_code=400,
                detail="Question cannot be empty"
            )
        
        # Query the RAG engine
        engine = get_engine()
        result = engine.query(request.question, request.chat_history)
        
        return QueryResponse(
            answer=result["answer"],
            sources=result["sources"],
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Query error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing query: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "chatbot.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
