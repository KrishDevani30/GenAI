"""
Indexing service using LlamaIndex and Pinecone.
Handles document chunking, embedding, and vector storage.
"""

from typing import List, Dict, Any, Optional
from pathlib import Path
from pinecone import Pinecone, ServerlessSpec
from llama_index.core import (
    Document,
    VectorStoreIndex,
    StorageContext,
    Settings,
)
from llama_index.core.node_parser import SentenceSplitter
from llama_index.vector_stores.pinecone import PineconeVectorStore
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.groq import Groq
from loguru import logger

from research_paper.config.settings import settings


class IndexingService:
    """
    Service for indexing documents into Pinecone vector store.
    Uses LlamaIndex for chunking and embedding generation.
    """
    
    def __init__(self):
        """Initialize Pinecone and LlamaIndex components."""
        # Initialize Pinecone with new API
        self.pc = Pinecone(api_key=settings.pinecone_api_key)
        
        # Configure LlamaIndex global settings with HuggingFace embeddings
        Settings.embed_model = HuggingFaceEmbedding(
            model_name=settings.embedding_model
        )
        
        Settings.llm = Groq(
            model=settings.groq_model,
            api_key=settings.groq_api_key
        )
        
        Settings.chunk_size = settings.chunk_size
        Settings.chunk_overlap = settings.chunk_overlap
        
        # Initialize node parser for chunking
        self.node_parser = SentenceSplitter(
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap
        )
        
        # Get or create Pinecone index
        self.index_name = settings.pinecone_index_name
        self._ensure_index_exists()
    
    def _ensure_index_exists(self) -> None:
        """
        Ensure Pinecone index exists, create if not.
        """
        try:
            # List existing indexes
            existing_indexes = [index.name for index in self.pc.list_indexes()]
            
            if self.index_name not in existing_indexes:
                logger.info(f"Creating Pinecone index: {self.index_name}")
                self.pc.create_index(
                    name=self.index_name,
                    dimension=settings.embedding_dimension,
                    metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1")
                )
                logger.info(f"Pinecone index created: {self.index_name}")
            else:
                logger.info(f"Pinecone index already exists: {self.index_name}")
        except Exception as e:
            logger.error(f"Failed to ensure Pinecone index: {str(e)}")
            raise
    
    async def index_paper(
        self,
        paper_id: str,
        text: str,
        metadata: Dict[str, Any],
        sections: Optional[Dict[str, str]] = None
    ) -> int:
        """
        Index a paper's content into Pinecone.
        
        Args:
            paper_id: Unique paper identifier
            text: Full text content
            metadata: Paper metadata (title, authors, etc.)
            sections: Optional dict of section names to content
            
        Returns:
            Number of chunks indexed
            
        Raises:
            Exception: If indexing fails
        """
        try:
            logger.info(f"Indexing paper {paper_id}")
            
            # Create namespace for this paper
            namespace = f"paper_{paper_id}"
            
            # Prepare documents
            documents = []
            
            # Index full text
            doc = Document(
                text=text,
                metadata={
                    **metadata,
                    "paper_id": paper_id,
                    "section_name": "full_text"
                }
            )
            documents.append(doc)
            
            # Index individual sections if available
            if sections:
                for section_name, section_content in sections.items():
                    if section_content.strip():
                        doc = Document(
                            text=section_content,
                            metadata={
                                **metadata,
                                "paper_id": paper_id,
                                "section_name": section_name
                            }
                        )
                        documents.append(doc)
            
            # Create vector store with namespace
            pinecone_index = self.pc.Index(self.index_name)
            vector_store = PineconeVectorStore(
                pinecone_index=pinecone_index,
                namespace=namespace
            )
            
            # Create storage context
            storage_context = StorageContext.from_defaults(
                vector_store=vector_store
            )
            
            # Create index and store embeddings
            index = VectorStoreIndex.from_documents(
                documents,
                storage_context=storage_context,
                show_progress=True
            )
            
            # Count chunks
            num_chunks = len(index.docstore.docs)
            
            logger.info(f"Successfully indexed paper {paper_id}: {num_chunks} chunks")
            return num_chunks
            
        except Exception as e:
            logger.error(f"Failed to index paper {paper_id}: {str(e)}")
            raise
    
    async def delete_paper_index(self, paper_id: str) -> bool:
        """
        Delete all vectors for a paper from Pinecone.
        
        Args:
            paper_id: Paper identifier
            
        Returns:
            True if successful
        """
        try:
            namespace = f"paper_{paper_id}"
            pinecone_index = self.pc.Index(self.index_name)
            
            # Delete all vectors in this namespace
            pinecone_index.delete(delete_all=True, namespace=namespace)
            
            logger.info(f"Deleted index for paper {paper_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to delete index for paper {paper_id}: {str(e)}")
            return False
    
    def get_index_stats(self) -> Dict[str, Any]:
        """
        Get statistics about the Pinecone index.
        
        Returns:
            Dictionary with index statistics
        """
        try:
            pinecone_index = self.pc.Index(self.index_name)
            stats = pinecone_index.describe_index_stats()
            return stats
        except Exception as e:
            logger.error(f"Failed to get index stats: {str(e)}")
            return {}
