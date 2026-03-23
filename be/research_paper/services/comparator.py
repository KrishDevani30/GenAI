"""
Comparator service for comparing multiple research papers.
Generates structured comparisons across different aspects.
"""

from typing import List, Dict, Any
from datetime import datetime
from groq import Groq
from loguru import logger

from research_paper.config.settings import settings
from research_paper.models.paper import Paper
from research_paper.schemas.comparison import (
    PaperComparison,
    PaperComparisonItem,
    ComparisonAspect,
    ComparisonTable,
    ComparisonTableRow
)


class ComparatorService:
    """
    Service for comparing multiple research papers.
    Generates structured comparisons and comparison tables.
    """
    
    def __init__(self):
        """Initialize Groq client."""
        self.client = Groq(api_key=settings.groq_api_key)
        self.model = settings.groq_model
    
    async def compare_papers(
        self,
        papers: List[Paper],
        aspects: List[str],
        include_table: bool = True
    ) -> PaperComparison:
        """
        Compare multiple papers across specified aspects.
        
        Args:
            papers: List of Paper documents to compare
            aspects: Aspects to compare (e.g., "methodology", "results")
            include_table: Whether to generate comparison table
            
        Returns:
            PaperComparison object with structured comparison
        """
        logger.info(f"Comparing {len(papers)} papers on {len(aspects)} aspects")
        
        # Create paper comparison items
        paper_items = [
            PaperComparisonItem(
                paper_id=str(paper.id),
                title=paper.title,
                authors=paper.authors,
                publication_date=paper.publication_date
            )
            for paper in papers
        ]
        
        # Compare on each aspect
        aspect_comparisons = []
        for aspect in aspects:
            comparison = await self._compare_aspect(papers, aspect)
            aspect_comparisons.append(comparison)
        
        # Generate overall summary
        overall_summary = await self._generate_overall_summary(papers, aspect_comparisons)
        
        # Extract key differences and similarities
        differences = await self._extract_differences(papers, aspect_comparisons)
        similarities = await self._extract_similarities(papers, aspect_comparisons)
        
        # Generate comparison table
        table = None
        if include_table:
            table = await self._generate_comparison_table(papers, aspect_comparisons)
        
        return PaperComparison(
            papers=paper_items,
            aspects=aspect_comparisons,
            table=table,
            overall_summary=overall_summary,
            key_differences=differences,
            key_similarities=similarities,
            generated_at=datetime.utcnow()
        )
    
    async def _compare_aspect(
        self,
        papers: List[Paper],
        aspect: str
    ) -> ComparisonAspect:
        """
        Compare papers on a specific aspect.
        
        Args:
            papers: Papers to compare
            aspect: Aspect to compare on
            
        Returns:
            ComparisonAspect object
        """
        # Build prompt with paper information
        papers_text = "\n\n".join([
            f"Paper {i+1}: {paper.title}\n{paper.abstract or paper.full_text[:1000]}"
            for i, paper in enumerate(papers)
        ])
        
        prompt = f"""Compare the following research papers specifically on: {aspect}

{papers_text}

For each paper, describe their approach to {aspect}.
Then provide a summary comparing and contrasting them.

Format:
Paper 1 ({papers[0].title}): [description]
Paper 2 ({papers[1].title}): [description]
...
Summary: [comparison summary]
"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.4,
            max_tokens=800
        )
        
        content = response.choices[0].message.content.strip()
        
        # Parse response (simple implementation)
        comparisons = {}
        summary = ""
        
        import re
        lines = content.split('\n')
        for line in lines:
            if line.startswith('Paper'):
                # Extract paper number and description
                parts = line.split(':', 1)
                if len(parts) == 2:
                    num_match = re.search(r'Paper\s+(\d+)', parts[0])
                    if num_match:
                        paper_num = int(num_match.group(1)) - 1
                        if 0 <= paper_num < len(papers):
                            comparisons[str(papers[paper_num].id)] = parts[1].strip()
            elif line.startswith('Summary:'):
                summary = line.replace('Summary:', '').strip()
        
        return ComparisonAspect(
            aspect_name=aspect,
            comparisons=comparisons,
            summary=summary or content
        )
    
    async def _generate_overall_summary(
        self,
        papers: List[Paper],
        aspects: List[ComparisonAspect]
    ) -> str:
        """Generate an overall comparison summary."""
        aspects_text = "\n".join([
            f"{aspect.aspect_name}: {aspect.summary}"
            for aspect in aspects
        ])
        
        prompt = f"""Based on the following aspect-by-aspect comparisons of {len(papers)} research papers,
provide a concise overall summary (2-3 sentences) highlighting the main themes and differences.

{aspects_text}

Overall Summary:"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=200
        )
        
        return response.choices[0].message.content.strip()
    
    async def _extract_differences(
        self,
        papers: List[Paper],
        aspects: List[ComparisonAspect]
    ) -> List[str]:
        """Extract key differences between papers."""
        aspects_text = "\n".join([aspect.summary for aspect in aspects])
        
        prompt = f"""Based on these comparisons, list 3-5 key differences between the papers.
Be specific and concise.

{aspects_text}

Key Differences (as bullet points):"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=300
        )
        
        content = response.choices[0].message.content.strip()
        
        # Extract bullet points
        differences = [
            line.strip().lstrip('-•*').strip()
            for line in content.split('\n')
            if line.strip() and (line.strip().startswith('-') or line.strip().startswith('•'))
        ]
        
        return differences[:5]
    
    async def _extract_similarities(
        self,
        papers: List[Paper],
        aspects: List[ComparisonAspect]
    ) -> List[str]:
        """Extract key similarities between papers."""
        aspects_text = "\n".join([aspect.summary for aspect in aspects])
        
        prompt = f"""Based on these comparisons, list 3-5 key similarities or common themes between the papers.

{aspects_text}

Key Similarities (as bullet points):"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=300
        )
        
        content = response.choices[0].message.content.strip()
        
        # Extract bullet points
        similarities = [
            line.strip().lstrip('-•*').strip()
            for line in content.split('\n')
            if line.strip() and (line.strip().startswith('-') or line.strip().startswith('•'))
        ]
        
        return similarities[:5]
    
    async def _generate_comparison_table(
        self,
        papers: List[Paper],
        aspects: List[ComparisonAspect]
    ) -> ComparisonTable:
        """Generate a structured comparison table."""
        headers = [paper.title for paper in papers]
        
        rows = []
        for aspect in aspects:
            values = {}
            for paper in papers:
                paper_id = str(paper.id)
                # Get comparison text for this paper on this aspect
                value = aspect.comparisons.get(paper_id, "N/A")
                # Store full value without truncation
                values[paper.title] = value
            
            rows.append(
                ComparisonTableRow(
                    aspect=aspect.aspect_name,
                    values=values
                )
            )
        
        return ComparisonTable(
            headers=headers,
            rows=rows
        )
