"""
PDF parsing service using LlamaParse.
Extracts text and structure from PDF files.
"""

from typing import Dict, List, Optional
from pathlib import Path
from llama_parse import LlamaParse
from loguru import logger

from research_paper.config.settings import settings


class PDFParserService:
    """
    Service for parsing PDF files using LlamaParse.
    Extracts text, sections, and metadata from research papers.
    """
    
    def __init__(self):
        """Initialize LlamaParse client."""
        self.parser = LlamaParse(
            api_key=settings.llama_cloud_api_key,
            result_type="markdown",  # Get structured markdown output
            verbose=True,
            language="en",
        )
    
    async def parse_pdf(self, file_path: Path) -> Dict[str, any]:
        """
        Parse a PDF file and extract structured content.
        
        Args:
            file_path: Path to the PDF file
            
        Returns:
            Dictionary containing:
                - full_text: Complete extracted text
                - sections: Dict of section names to content
                - num_pages: Number of pages
                - metadata: Additional metadata
                
        Raises:
            Exception: If parsing fails
        """
        try:
            logger.info(f"Parsing PDF: {file_path}")
            
            # Parse the PDF
            documents = await self.parser.aload_data(str(file_path))
            
            if not documents:
                raise ValueError("No content extracted from PDF")
            
            # Combine all document text
            full_text = "\n\n".join([doc.text for doc in documents])
            
            # Extract sections (basic implementation)
            sections = self._extract_sections(full_text)
            
            # Get metadata
            metadata = {
                "num_pages": len(documents),
                "num_chunks": len(documents),
            }
            
            logger.info(f"Successfully parsed PDF: {file_path} ({metadata['num_pages']} pages)")
            
            return {
                "full_text": full_text,
                "sections": sections,
                "num_pages": metadata["num_pages"],
                "metadata": metadata,
            }
            
        except Exception as e:
            logger.error(f"Failed to parse PDF {file_path}: {str(e)}")
            raise
    
    def _extract_sections(self, text: str) -> Dict[str, str]:
        """
        Extract sections from markdown text.
        Looks for common academic paper sections.
        
        Args:
            text: Full text in markdown format
            
        Returns:
            Dictionary mapping section names to content
        """
        import re
        
        # Common section headers in academic papers
        section_patterns = [
            r'#+\s*(Abstract)',
            r'#+\s*(Introduction)',
            r'#+\s*(Related Work|Literature Review)',
            r'#+\s*(Methodology|Methods|Approach)',
            r'#+\s*(Experiments?|Results)',
            r'#+\s*(Discussion)',
            r'#+\s*(Conclusion)',
            r'#+\s*(References)',
        ]
        
        sections = {}
        
        # Find all section headers
        for pattern in section_patterns:
            matches = list(re.finditer(pattern, text, re.IGNORECASE))
            
            for i, match in enumerate(matches):
                section_name = match.group(1)
                start_pos = match.end()
                
                # Find end position (next section or end of text)
                if i < len(matches) - 1:
                    end_pos = matches[i + 1].start()
                else:
                    # Find next major section
                    next_section = re.search(r'\n#+\s+', text[start_pos:])
                    end_pos = start_pos + next_section.start() if next_section else len(text)
                
                # Extract section content
                content = text[start_pos:end_pos].strip()
                sections[section_name] = content
        
        return sections
    
    async def extract_metadata_from_text(self, text: str) -> Dict[str, any]:
        """
        Extract metadata like title, authors from parsed text.
        
        Args:
            text: Parsed text from PDF
            
        Returns:
            Dictionary with extracted metadata
        """
        import re
        
        metadata = {}
        
        # Try to extract title (usually first heading)
        title_match = re.search(r'^#\s+(.+)$', text, re.MULTILINE)
        if title_match:
            metadata["title"] = title_match.group(1).strip()
        
        # Try to extract authors (common patterns)
        # This is a simple heuristic and may need improvement
        author_patterns = [
            r'(?:Authors?|By):\s*(.+)',
            r'\*\*Authors?\*\*:\s*(.+)',
        ]
        
        for pattern in author_patterns:
            author_match = re.search(pattern, text, re.IGNORECASE)
            if author_match:
                authors_text = author_match.group(1)
                # Split by common delimiters
                authors = re.split(r',|;|\sand\s', authors_text)
                metadata["authors"] = [a.strip() for a in authors if a.strip()]
                break
        
        return metadata
