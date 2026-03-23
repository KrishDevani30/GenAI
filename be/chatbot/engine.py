import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from pinecone import Pinecone, ServerlessSpec
from llama_index.core import (
    VectorStoreIndex,
    SimpleDirectoryReader,
    StorageContext,
    Settings,
    PromptTemplate,
)
from llama_index.vector_stores.pinecone import PineconeVectorStore
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.groq import Groq
from llama_index.core.query_engine import BaseQueryEngine
from chatbot.config import settings


# Custom system prompt to prevent hallucination and format in markdown
SYSTEM_PROMPT = """You are a helpful college assistant. Your role is to answer questions specifically using the provided context from college documents.

CRITICAL RULES:
1. Answer questions ONLY using information from the provided context.
2. If the answer is not contained in the context, you MUST respond with: "I don't have this information in the available documents."
3. Do NOT use any outside knowledge or make assumptions.
4. Do NOT hallucinate or fabricate information.
5. Always cite the source document name and page number when providing answers.
6. Be concise and accurate.

FORMATTING RULES:
1. Format your response in clean, readable markdown.
2. Use **bold** for important terms and key information.
3. Use bullet points (-) or numbered lists (1., 2., 3.) for multiple items.
4. Use headers (##, ###) to organize longer responses.
5. Include source citations at the end in the format: `[Source: filename.pdf, Page: X]`
6. Use line breaks to separate sections for better readability.

Example format:
## Answer

The admission requirements are:

1. **Bachelor's Degree** - Required in relevant field
2. **Minimum Marks** - 50% in qualifying examination
3. **Entrance Test** - Valid score required

**Source:** [Admission-Booklet-2025-26.pdf, Page: 8]
"""

# Text QA Template
TEXT_QA_TEMPLATE = PromptTemplate(
    SYSTEM_PROMPT + "\n\nContext information is below.\n"
    "---------------------\n"
    "{context_str}\n"
    "---------------------\n"
    "Given the context information and not prior knowledge, "
    "answer the query. Format your response in markdown.\n"
    "Query: {query_str}\n"
    "Answer: "
)


class RAGEngine:
    """RAG Engine for document indexing and querying using Pinecone and Groq."""
    
    def __init__(self):
        """Initialize the RAG engine with Groq LLM and Pinecone vector store."""
        # Configure global settings
        Settings.embed_model = HuggingFaceEmbedding(
            model_name="sentence-transformers/all-mpnet-base-v2"
        )
        Settings.llm = Groq(
            model=settings.GROQ_MODEL,
            api_key=settings.GROQ_API_KEY,
            temperature=settings.LLM_TEMPERATURE,
        )
        Settings.chunk_size = settings.CHUNK_SIZE
        Settings.chunk_overlap = settings.CHUNK_OVERLAP
        
        self.index: Optional[VectorStoreIndex] = None
        self.pc_client: Optional[Pinecone] = None
        self._initialize_pinecone()
        self._initialize_index()
    
    def _initialize_pinecone(self) -> None:
        """Initialize Pinecone client and create index if needed."""
        try:
            # Initialize Pinecone client
            self.pc_client = Pinecone(api_key=settings.PINECONE_API_KEY)
            
            # Check if index exists
            existing_indexes = [index.name for index in self.pc_client.list_indexes()]
            
            if settings.PINECONE_INDEX not in existing_indexes:
                print(f"Creating new Pinecone index: {settings.PINECONE_INDEX}")
                self.pc_client.create_index(
                    name=settings.PINECONE_INDEX,
                    dimension=settings.PINECONE_DIMENSION,
                    metric=settings.PINECONE_METRIC,
                    spec=ServerlessSpec(
                        cloud="aws",
                        region="us-east-1"
                    )
                )
                print(f"Index '{settings.PINECONE_INDEX}' created successfully!")
            else:
                print(f"Using existing Pinecone index: {settings.PINECONE_INDEX}")
            
        except Exception as e:
            print(f"Error initializing Pinecone: {str(e)}")
            raise
    
    def _initialize_index(self) -> None:
        """Initialize or load existing Pinecone index."""
        try:
            # Get Pinecone index
            pinecone_index = self.pc_client.Index(settings.PINECONE_INDEX)
            
            # Create vector store
            vector_store = PineconeVectorStore(pinecone_index=pinecone_index)
            storage_context = StorageContext.from_defaults(vector_store=vector_store)
            
            # Get index stats
            stats = pinecone_index.describe_index_stats()
            vector_count = stats.get('total_vector_count', 0)
            
            if vector_count > 0:
                print(f"Loading existing index with {vector_count} vectors...")
                self.index = VectorStoreIndex.from_vector_store(
                    vector_store=vector_store,
                    storage_context=storage_context,
                )
            else:
                print("Creating new empty index...")
                self.index = VectorStoreIndex.from_documents(
                    documents=[],
                    storage_context=storage_context,
                )
            
            print("Index initialized successfully!")
            
        except Exception as e:
            print(f"Error initializing index: {str(e)}")
            raise
    
    def process_pdf(self, file_path: Path) -> Dict[str, Any]:
        """
        Process and index a PDF or DOCX file.
        
        Args:
            file_path: Path to the PDF or DOCX file
            
        Returns:
            Dictionary with processing status and metadata
        """
        try:
            if not file_path.exists():
                raise FileNotFoundError(f"File not found: {file_path}")
            
            # Check if this document is already indexed
            print(f"Checking if {file_path.name} is already indexed...")
            if self._is_pdf_already_indexed(file_path.name):
                print(f"Document '{file_path.name}' is already indexed. Skipping upload.")
                return {
                    "status": "success",
                    "file_name": file_path.name,
                    "chunks_processed": 0,
                    "message": f"PDF '{file_path.name}' is already indexed. No need to re-upload.",
                    "already_indexed": True,
                }
            
            # Load document
            print(f"Loading document: {file_path.name}")
            reader = SimpleDirectoryReader(
                input_files=[str(file_path)],
                filename_as_id=True,
            )
            documents = reader.load_data()
            
            if not documents:
                raise ValueError("No documents loaded from file")
            
            print(f"Loaded {len(documents)} document pages")
            
            # Debug: Show first document content
            if documents:
                first_doc = documents[0]
                print(f"First document text length: {len(first_doc.text)} characters")
                print(f"First 200 characters: {first_doc.text[:200]}")
                print(f"Metadata: {first_doc.metadata}")
            
            # Add filename metadata to each document
            total_chars = 0
            for doc in documents:
                doc.metadata["file_name"] = file_path.name
                total_chars += len(doc.text)
            
            print(f"Total text extracted: {total_chars} characters")
            
            # Insert documents into index
            print(f"Indexing {len(documents)} document chunks...")
            for doc in documents:
                self.index.insert(doc)
            
            return {
                "status": "success",
                "file_name": file_path.name,
                "chunks_processed": len(documents),
                "total_characters": total_chars,
                "message": f"Successfully indexed {file_path.name}",
                "already_indexed": False,
            }
            
        except Exception as e:
            print(f"Error processing PDF: {str(e)}")
            import traceback
            traceback.print_exc()
            return {
                "status": "error",
                "file_name": file_path.name if file_path else "unknown",
                "message": str(e),
            }
    
    def _is_pdf_already_indexed(self, filename: str) -> bool:
        """
        Check if a PDF with the given filename is already indexed in Pinecone.
        
        Args:
            filename: Name of the PDF file
            
        Returns:
            True if the PDF is already indexed, False otherwise
        """
        try:
            # Query the index for any documents with this filename
            query_engine = self.index.as_query_engine(similarity_top_k=1)
            
            # Use a simple query to check if documents exist with this filename
            # We'll check by querying with the filename itself
            response = query_engine.query(f"filename:{filename}")
            
            # Check if any source nodes have this filename
            if hasattr(response, 'source_nodes') and response.source_nodes:
                for node in response.source_nodes:
                    if node.metadata.get("file_name") == filename:
                        return True
            
            return False
            
        except Exception as e:
            print(f"Error checking for duplicate PDF: {str(e)}")
            # If there's an error checking, assume it's not indexed to be safe
            return False
    
    def get_query_engine(self) -> BaseQueryEngine:
        """
        Get a query engine with custom prompt template.
        
        Returns:
            Configured query engine
        """
        if self.index is None:
            raise RuntimeError("Index not initialized")
        
        query_engine = self.index.as_query_engine(
            similarity_top_k=settings.SIMILARITY_TOP_K,
            text_qa_template=TEXT_QA_TEMPLATE,
        )
        
        return query_engine
    
    def query(self, question: str, chat_history: list = None) -> Dict[str, Any]:
        """
        Query the RAG system with optional conversation history.
        
        Args:
            question: User's question
            chat_history: List of {role, content} dicts from prior turns
            
        Returns:
            Dictionary with answer and source citations
        """
        try:
            query_engine = self.get_query_engine()
            
            # Build context-aware prompt if history exists
            if chat_history:
                history_str = "\n".join(
                    f"{msg['role'].capitalize()}: {msg['content']}"
                    for msg in chat_history[-6:]  # Last 6 messages = 3 turns
                )
                augmented_question = (
                    f"Conversation history:\n{history_str}\n"
                    f"\nCurrent question: {question}"
                )
            else:
                augmented_question = question
            
            response = query_engine.query(augmented_question)
            
            # Extract sources from response
            sources = []
            if hasattr(response, 'source_nodes'):
                for node in response.source_nodes:
                    source_info = {
                        "file": node.metadata.get("file_name", "unknown"),
                        "page": node.metadata.get("page_label", "unknown"),
                        "score": round(node.score, 3) if hasattr(node, 'score') else None,
                    }
                    sources.append(source_info)
            
            return {
                "answer": str(response),
                "sources": sources,
            }
            
        except Exception as e:
            print(f"Error during query: {str(e)}")
            return {
                "answer": f"An error occurred while processing your question: {str(e)}",
                "sources": [],
            }


# Global engine instance
_engine: Optional[RAGEngine] = None


def get_engine() -> RAGEngine:
    """Get or create the global RAG engine instance."""
    global _engine
    if _engine is None:
        _engine = RAGEngine()
    return _engine
