"""
ArXiv paper search and download service.
Handles searching ArXiv API and downloading papers.
"""

import asyncio
from typing import List, Dict, Any
from pathlib import Path
import arxiv
from loguru import logger

from research_paper.config.settings import settings
from research_paper.utils.file_utils import get_upload_path
from research_paper.utils.text_utils import extract_arxiv_id


class PaperSearchService:
    """
    Service for searching and downloading papers from ArXiv.
    Implements rate limiting to respect ArXiv API guidelines.
    """
    
    def __init__(self):
        """Initialize the service with rate limiting."""
        self.rate_limit_seconds = settings.arxiv_rate_limit_seconds
        self.last_request_time = 0.0
    
    async def _rate_limit(self) -> None:
        """
        Enforce rate limiting between ArXiv API requests.
        Waits if necessary to maintain rate limit.
        """
        import time
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        
        if time_since_last < self.rate_limit_seconds:
            wait_time = self.rate_limit_seconds - time_since_last
            logger.debug(f"Rate limiting: waiting {wait_time:.2f}s")
            await asyncio.sleep(wait_time)
        
        self.last_request_time = time.time()
    
    async def search_papers(
        self,
        query: str,
        max_results: int = 10,
        sort_by: str = "relevance"
    ) -> List[Dict[str, Any]]:
        """
        Search ArXiv for papers matching the query.
        
        Args:
            query: Search query string
            max_results: Maximum number of results to return
            sort_by: Sort order ("relevance", "lastUpdatedDate", "submittedDate")
            
        Returns:
            List of paper metadata dictionaries
        """
        await self._rate_limit()
        
        # Map sort_by to arxiv.SortCriterion
        sort_criterion_map = {
            "relevance": arxiv.SortCriterion.Relevance,
            "lastUpdatedDate": arxiv.SortCriterion.LastUpdatedDate,
            "submittedDate": arxiv.SortCriterion.SubmittedDate,
        }
        sort_criterion = sort_criterion_map.get(sort_by, arxiv.SortCriterion.Relevance)
        
        try:
            # Create search client
            client = arxiv.Client()
            search = arxiv.Search(
                query=query,
                max_results=max_results,
                sort_by=sort_criterion
            )
            
            # Execute search in thread pool (arxiv library is synchronous)
            loop = asyncio.get_event_loop()
            results = await loop.run_in_executor(
                None,
                lambda: list(client.results(search))
            )
            
            # Convert results to dictionaries
            papers = []
            for result in results:
                paper_data = {
                    "title": result.title,
                    "authors": [author.name for author in result.authors],
                    "abstract": result.summary,
                    "arxiv_id": extract_arxiv_id(result.entry_id),
                    "arxiv_url": result.entry_id,
                    "publication_date": result.published,
                    "pdf_url": result.pdf_url,
                    "doi": result.doi,
                }
                papers.append(paper_data)
            
            logger.info(f"Found {len(papers)} papers for query: '{query}'")
            return papers
            
        except Exception as e:
            logger.error(f"ArXiv search failed: {str(e)}")
            raise
    
    async def download_paper(
        self,
        arxiv_id: str,
        pdf_url: str
    ) -> Path:
        """
        Download a paper PDF from ArXiv.
        
        Args:
            arxiv_id: ArXiv paper ID
            pdf_url: URL to the PDF
            
        Returns:
            Path to the downloaded PDF file
            
        Raises:
            Exception: If download fails
        """
        await self._rate_limit()
        
        try:
            # Generate filename
            filename = f"arxiv_{arxiv_id}.pdf"
            destination = get_upload_path(filename)
            
            # Create client and download
            client = arxiv.Client()
            
            # Find the paper by ID
            search = arxiv.Search(id_list=[arxiv_id])
            loop = asyncio.get_event_loop()
            results = await loop.run_in_executor(
                None,
                lambda: list(client.results(search))
            )
            
            if not results:
                raise ValueError(f"Paper {arxiv_id} not found")
            
            paper = results[0]
            
            # Download PDF
            # download_pdf takes (dirpath, filename)
            await loop.run_in_executor(
                None,
                lambda: paper.download_pdf(dirpath=str(destination.parent), filename=destination.name)
            )
            
            logger.info(f"Downloaded paper {arxiv_id} to {destination}")
            return destination
            
        except Exception as e:
            logger.error(f"Failed to download paper {arxiv_id}: {str(e)}")
            raise
    
    async def get_paper_metadata(self, arxiv_id: str) -> Dict[str, Any]:
        """
        Get metadata for a specific ArXiv paper.
        
        Args:
            arxiv_id: ArXiv paper ID
            
        Returns:
            Paper metadata dictionary
        """
        await self._rate_limit()
        
        try:
            client = arxiv.Client()
            search = arxiv.Search(id_list=[arxiv_id])
            
            loop = asyncio.get_event_loop()
            results = await loop.run_in_executor(
                None,
                lambda: list(client.results(search))
            )
            
            if not results:
                raise ValueError(f"Paper {arxiv_id} not found")
            
            result = results[0]
            return {
                "title": result.title,
                "authors": [author.name for author in result.authors],
                "abstract": result.summary,
                "arxiv_id": extract_arxiv_id(result.entry_id),
                "arxiv_url": result.entry_id,
                "publication_date": result.published,
                "pdf_url": result.pdf_url,
                "doi": result.doi,
            }
            
        except Exception as e:
            logger.error(f"Failed to get metadata for {arxiv_id}: {str(e)}")
            raise
