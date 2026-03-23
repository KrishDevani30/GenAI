"""
Query engine service using LlamaIndex for RAG-based question answering.
Handles querying vector store and generating answers.
"""

from typing import List, Dict, Any, Optional
import time
import pinecone
from llama_index.core import VectorStoreIndex, StorageContext
from llama_index.vector_stores.pinecone import PineconeVectorStore
from llama_index.core.query_engine import RetrieverQueryEngine
from llama_index.core.retrievers import VectorIndexRetriever
from llama_index.core.response_synthesizers import get_response_synthesizer
from llama_index.core.response_synthesizers import ResponseMode
from llama_index.core import Settings
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.groq import Groq
from loguru import logger

from research_paper.config.settings import settings
from research_paper.schemas.query import SourceChunk


class QueryEngineService:
    """
    Service for querying indexed papers using RAG.
    Retrieves relevant chunks and generates answers using LLM.
    """
    
    def __init__(self):
        """Initialize Pinecone connection and LlamaIndex settings."""
        # Configure Settings
        Settings.embed_model = HuggingFaceEmbedding(
            model_name=settings.embedding_model
        )
        self.llm = Groq(
            model=settings.groq_model,
            api_key=settings.groq_api_key
        )
        Settings.llm = self.llm
        logger.info(f"QueryEngine initialized with LLM: {settings.groq_model}")
        from pinecone import Pinecone
        self.pc = Pinecone(api_key=settings.pinecone_api_key)
        self.index_name = settings.pinecone_index_name
        self.pinecone_index = self.pc.Index(self.index_name)
    
    async def query(
        self,
        question: str,
        paper_ids: Optional[List[str]] = None,
        max_sources: int = 5,
        temperature: float = 0.7,
        chat_history: Optional[List[Dict[str, str]]] = None
    ) -> Dict[str, Any]:
        """
        Query papers and generate an answer, with optional conversation history.
        
        Args:
            question: User's question
            paper_ids: Optional list of specific paper IDs to query
            max_sources: Maximum number of source chunks to retrieve
            temperature: LLM temperature for response generation
            chat_history: Prior conversation turns as [{role, content}]
            
        Returns:
            Dictionary containing answer, sources, confidence_score, response_time_ms
        """
        start_time = time.time()
        
        try:
            logger.info(f"Processing query: '{question}'")
            
            # Build context-aware prompt from history
            if chat_history:
                history_str = "\n".join(
                    f"{msg['role'].capitalize()}: {msg['content']}"
                    for msg in chat_history[-6:]  # Last 6 messages = 3 full turns
                )
                augmented_question = (
                    f"Conversation history:\n{history_str}\n"
                    f"\nCurrent question: {question}"
                )
            else:
                augmented_question = question
            # Determine namespaces to query
            if paper_ids:
                namespaces = [f"paper_{pid}" for pid in paper_ids]
            else:
                # Query global namespace (all papers)
                namespaces = ["global"]
            
            # Create vector store and index
            vector_store = PineconeVectorStore(
                pinecone_index=self.pinecone_index,
                namespace=namespaces[0] if len(namespaces) == 1 else None
            )
            
            storage_context = StorageContext.from_defaults(
                vector_store=vector_store
            )
            
            index = VectorStoreIndex.from_vector_store(
                vector_store=vector_store,
                storage_context=storage_context
            )
            
            # Create retriever
            retriever = VectorIndexRetriever(
                index=index,
                similarity_top_k=max_sources
            )
            
            # Create response synthesizer
            response_synthesizer = get_response_synthesizer(
                response_mode=ResponseMode.TREE_SUMMARIZE,  # Good for multi-document queries
                verbose=True,
                llm=self.llm
            )
            
            # Create query engine
            query_engine = RetrieverQueryEngine(
                retriever=retriever,
                response_synthesizer=response_synthesizer
            )
            
            # Execute query
            response = query_engine.query(augmented_question)
            
            # Extract source chunks
            sources = []
            if hasattr(response, 'source_nodes'):
                for node in response.source_nodes:
                    source = SourceChunk(
                        paper_id=node.metadata.get("paper_id", "unknown"),
                        paper_title=node.metadata.get("title", "Unknown"),
                        chunk_text=node.text[:500],  # Truncate for response
                        section_name=node.metadata.get("section_name"),
                        page_number=node.metadata.get("page_number"),
                        relevance_score=node.score if hasattr(node, 'score') else 0.0
                    )
                    sources.append(source)
            
            # Calculate confidence (average of source scores)
            confidence_score = None
            if sources:
                scores = [s.relevance_score for s in sources if s.relevance_score > 0]
                if scores:
                    confidence_score = sum(scores) / len(scores)
            
            # Calculate response time
            response_time_ms = int((time.time() - start_time) * 1000)
            
            logger.info(f"Query completed in {response_time_ms}ms with {len(sources)} sources")
            
            return {
                "answer": str(response),
                "sources": sources,
                "confidence_score": confidence_score,
                "response_time_ms": response_time_ms
            }
            
        except Exception as e:
            logger.error(f"Query failed: {str(e)}")
            raise
    
    async def query_specific_paper(
        self,
        paper_id: str,
        question: str,
        max_sources: int = 5
    ) -> Dict[str, Any]:
        """
        Query a specific paper.
        
        Args:
            paper_id: Paper to query
            question: User's question
            max_sources: Maximum number of source chunks
            
        Returns:
            Query result dictionary
        """
        return await self.query(
            question=question,
            paper_ids=[paper_id],
            max_sources=max_sources
        )
    
    async def compare_papers_on_topic(
        self,
        paper_ids: List[str],
        topic: str,
        max_sources_per_paper: int = 3
    ) -> Dict[str, Any]:
        """
        Compare multiple papers on a specific topic.
        
        Args:
            paper_ids: Papers to compare
            topic: Topic to compare on
            max_sources_per_paper: Sources to retrieve per paper
            
        Returns:
            Comparison result
        """
        question = f"Compare and contrast the following papers regarding {topic}. Highlight key differences and similarities."
        
        return await self.query(
            question=question,
            paper_ids=paper_ids,
            max_sources=len(paper_ids) * max_sources_per_paper
        )
