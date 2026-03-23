# Research Paper Summarizer API

A production-grade FastAPI backend for managing, indexing, and intelligently querying research papers using LlamaIndex, Pinecone, and GroqCloud.

## Features

- 📄 **Paper Management**: Upload PDFs or search/download from ArXiv
- 🔍 **Intelligent Search**: Vector-based semantic search using Pinecone
- 💬 **Question Answering**: RAG-based Q&A with source citations
- 📊 **Structured Summaries**: Auto-generated summaries with key findings
- 🔬 **Paper Comparison**: Multi-paper comparison across different aspects
- ⚡ **Async Processing**: Background tasks for PDF parsing and indexing
- 🗄️ **MongoDB Storage**: Metadata and query history persistence
- 🔐 **Production Ready**: Proper error handling, logging, and validation

## Tech Stack

- **Framework**: FastAPI (Python 3.11+)
- **Database**: MongoDB (Beanie ODM)
- **Vector Store**: Pinecone
- **AI/ML**: LlamaIndex, GroqCloud, HuggingFace Embeddings (Sentence Transformers)
- **PDF Parsing**: LlamaParse
- **Paper Search**: ArXiv Python library
- **Task Queue**: Celery + Redis
- **Testing**: pytest + httpx

## Project Structure

```
app/
├── main.py                    # FastAPI app initialization
├── config/
│   ├── settings.py            # Pydantic settings
│   └── database.py            # MongoDB connection
├── models/
│   ├── paper.py               # Paper document model
│   └── query_log.py           # Query log model
├── schemas/
│   ├── paper.py               # Paper schemas
│   ├── query.py               # Query schemas
│   ├── summary.py             # Summary schemas
│   └── comparison.py          # Comparison schemas
├── routers/
│   ├── papers.py              # Paper endpoints
│   ├── queries.py             # Query endpoints
│   ├── summaries.py           # Summary endpoints
│   └── comparisons.py         # Comparison endpoints
├── services/
│   ├── paper_search.py        # ArXiv integration
│   ├── pdf_parser.py          # LlamaParse integration
│   ├── indexing.py            # Pinecone indexing
│   ├── query_engine.py        # RAG query engine
│   ├── summarizer.py          # Summary generation
│   └── comparator.py          # Paper comparison
├── repositories/
│   ├── paper_repo.py          # Paper data access
│   └── query_repo.py          # Query data access
├── dependencies/
│   └── deps.py                # Dependency injection
├── middleware/
│   └── error_handler.py       # Global error handling
└── utils/
    ├── file_utils.py          # File operations
    └── text_utils.py          # Text processing
```

## Setup

### 1. Clone and Install Dependencies

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

Required API keys:
- `MONGODB_URI`: MongoDB connection string
- `PINECONE_API_KEY`: Pinecone API key
- `PINECONE_ENVIRONMENT`: Pinecone environment
- `PINECONE_ENVIRONMENT`: Pinecone environment
- `GROQ_API_KEY`: Groq API key (for LLM)
- `LLAMA_CLOUD_API_KEY`: LlamaParse API key

### 3. Start MongoDB

```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or use MongoDB Atlas (cloud)
```

### 4. Start Redis (for Celery)

```bash
# Using Docker
docker run -d -p 6379:6379 --name redis redis:latest
```

### 5. Run the Application

```bash
# Development mode
python app/main.py

# Or with uvicorn
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

## API Endpoints

### Papers

- `POST /api/v1/papers/upload` - Upload PDF paper
- `POST /api/v1/papers/search` - Search and download from ArXiv
- `GET /api/v1/papers` - List all papers
- `GET /api/v1/papers/{paper_id}` - Get paper details
- `DELETE /api/v1/papers/{paper_id}` - Delete paper

### Queries

- `POST /api/v1/query` - Ask question about papers
- `GET /api/v1/query/history` - Get query history
- `POST /api/v1/query/{query_id}/feedback` - Submit feedback

### Summaries

- `GET /api/v1/papers/{paper_id}/summary` - Get structured summary

### Comparisons

- `POST /api/v1/papers/compare` - Compare multiple papers

### Health

- `GET /health` - Health check
- `GET /` - API information

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Usage Examples

### Upload a Paper

```bash
curl -X POST "http://localhost:8000/api/v1/papers/upload" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@paper.pdf"
```

### Search ArXiv

```bash
curl -X POST "http://localhost:8000/api/v1/papers/search" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "attention mechanisms in transformers",
    "max_results": 5,
    "sort_by": "relevance"
  }'
```

### Ask a Question

```bash
curl -X POST "http://localhost:8000/api/v1/query" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What are the main contributions of this paper?",
    "paper_ids": ["paper_id_here"],
    "max_sources": 5
  }'
```

### Get Summary

```bash
curl "http://localhost:8000/api/v1/papers/{paper_id}/summary?include_sections=true"
```

### Compare Papers

```bash
curl -X POST "http://localhost:8000/api/v1/papers/compare" \
  -H "Content-Type: application/json" \
  -d '{
    "paper_ids": ["id1", "id2", "id3"],
    "comparison_aspects": ["methodology", "results", "datasets"],
    "include_table": true
  }'
```

## Development

### Run Tests

```bash
pytest tests/ -v --cov=app
```

### Code Quality

```bash
# Format code
black app/

# Lint
flake8 app/

# Type checking
mypy app/
```

## Architecture

### Clean Architecture Layers

1. **Routers** (API Layer): Handle HTTP requests/responses
2. **Services** (Business Logic): Implement core functionality
3. **Repositories** (Data Access): Database operations
4. **Models** (Domain): Data structures
5. **Schemas** (Validation): Request/response validation

### Background Processing

Papers are processed asynchronously:
1. Upload/download → `UPLOADED` status
2. PDF parsing → `PARSING` status
3. Vector indexing → `INDEXING` status
4. Ready for queries → `READY` status

## Production Deployment

### Using Docker

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Environment Variables

Ensure all required environment variables are set in production.

### Monitoring

- Logs are written to `app.log` with rotation
- Health check endpoint: `/health`
- Use tools like Prometheus, Grafana for monitoring

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## Support

For issues and questions, please open a GitHub issue.
