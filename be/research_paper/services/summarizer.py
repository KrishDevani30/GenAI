"""
Summarizer service for generating structured paper summaries.
Uses LLM to create comprehensive summaries with caching.
"""

from typing import Dict, Any, Optional, List
from datetime import datetime
from groq import Groq
from loguru import logger

from research_paper.config.settings import settings
from research_paper.schemas.summary import (
    StructuredSummary,
    SectionSummary,
    KeyFinding,
    MethodologySummary
)
from research_paper.models.paper import Paper


class SummarizerService:
    """
    Service for generating structured summaries of research papers.
    Implements caching to avoid regenerating summaries.
    """
    
    def __init__(self):
        """Initialize Groq client for LLM inference."""
        self.client = Groq(api_key=settings.groq_api_key)
        self.model = settings.groq_model
    
    async def generate_summary(
        self,
        paper: Paper,
        include_sections: bool = True,
        include_key_findings: bool = True,
        include_methodology: bool = True,
        max_length: int = 500
    ) -> StructuredSummary:
        """
        Generate a structured summary for a paper.
        
        Args:
            paper: Paper document
            include_sections: Include section-by-section breakdown
            include_key_findings: Extract key findings
            include_methodology: Summarize methodology
            max_length: Maximum summary length in words
            
        Returns:
            StructuredSummary object
        """
        # Check cache first
        if paper.cached_summary:
            logger.info(f"Using cached summary for paper {paper.id}")
            return StructuredSummary(
                **paper.cached_summary,
                cached=True
            )
        
        logger.info(f"Generating new summary for paper {paper.id}")
        
        # Generate abstract summary
        abstract_summary = await self._generate_abstract_summary(
            paper.full_text or paper.abstract,
            max_length
        )
        
        # Generate main contribution
        main_contribution = await self._extract_main_contribution(
            paper.full_text or paper.abstract
        )
        
        # Generate section summaries
        sections = None
        if include_sections and paper.sections:
            sections = await self._generate_section_summaries(paper.sections)
        
        # Extract key findings
        key_findings = None
        if include_key_findings:
            key_findings = await self._extract_key_findings(
                paper.full_text or paper.abstract
            )
        
        # Summarize methodology
        methodology = None
        if include_methodology:
            methodology = await self._summarize_methodology(
                paper.sections.get("Methodology") or paper.sections.get("Methods") or ""
                if paper.sections else ""
            )
        
        # Create structured summary
        summary = StructuredSummary(
            paper_id=str(paper.id),
            paper_title=paper.title,
            abstract_summary=abstract_summary,
            main_contribution=main_contribution,
            sections=sections,
            key_findings=key_findings,
            methodology=methodology,
            total_pages=paper.num_chunks,
            generated_at=datetime.utcnow(),
            cached=False
        )
        
        # Cache the summary
        await self._cache_summary(paper, summary)
        
        return summary
    
    async def _generate_abstract_summary(self, text: str, max_length: int) -> str:
        """Generate a concise abstract summary."""
        prompt = f"""Summarize the following research paper in approximately {max_length} words.
Focus on the main problem, approach, and results.

Text:
{text[:3000]}  # Limit input length

Summary:"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=max_length * 2
        )
        
        return response.choices[0].message.content.strip()
    
    async def _extract_main_contribution(self, text: str) -> str:
        """Extract the main contribution of the paper."""
        prompt = f"""What is the main contribution or novelty of this research paper?
Provide a single, clear sentence.

Text:
{text[:3000]}

Main Contribution:"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=150
        )
        
        return response.choices[0].message.content.strip()
    
    async def _generate_section_summaries(
        self,
        sections: Dict[str, str]
    ) -> List[SectionSummary]:
        """Generate summaries for each section."""
        section_summaries = []
        
        for section_name, content in sections.items():
            if not content.strip() or section_name.lower() == "references":
                continue
            
            prompt = f"""Summarize the following section from a research paper.
Extract 3-5 key points as a bullet list.

Section: {section_name}
Content:
{content[:2000]}

Summary:"""
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=300
            )
            
            summary_text = response.choices[0].message.content.strip()
            
            # Extract key points (simple parsing)
            key_points = [
                line.strip().lstrip('-•*').strip()
                for line in summary_text.split('\n')
                if line.strip() and (line.strip().startswith('-') or line.strip().startswith('•'))
            ]
            
            section_summaries.append(
                SectionSummary(
                    section_name=section_name,
                    summary=summary_text,
                    key_points=key_points[:5]  # Limit to 5
                )
            )
        
        return section_summaries
    
    async def _extract_key_findings(self, text: str) -> List[KeyFinding]:
        """Extract key findings from the paper."""
        prompt = f"""Extract the 3-5 most important findings or results from this research paper.
For each finding, indicate its importance (high/medium/low).

Text:
{text[:3000]}

Format as:
- [Importance] Finding description

Key Findings:"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=400
        )
        
        findings_text = response.choices[0].message.content.strip()
        
        # Parse findings (simple implementation)
        findings = []
        for line in findings_text.split('\n'):
            if line.strip().startswith('-'):
                # Try to extract importance and finding
                import re
                match = re.match(r'-\s*\[(\w+)\]\s*(.+)', line)
                if match:
                    importance = match.group(1).lower()
                    finding = match.group(2).strip()
                    findings.append(
                        KeyFinding(
                            finding=finding,
                            importance=importance
                        )
                    )
        
        return findings[:5]  # Limit to 5
    
    async def _summarize_methodology(self, methodology_text: str) -> Optional[MethodologySummary]:
        """Summarize the methodology section."""
        if not methodology_text.strip():
            return None
        
        prompt = f"""Summarize the methodology of this research paper.
Extract:
1. Main approach/technique
2. Datasets used
3. Evaluation metrics
4. Limitations (if mentioned)

Methodology:
{methodology_text[:2000]}

Summary:"""
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=400
        )
        
        summary = response.choices[0].message.content.strip()
        
        # Simple parsing (can be improved)
        return MethodologySummary(
            approach=summary,
            datasets=[],  # Would need better parsing
            metrics=[],  # Would need better parsing
            limitations=None
        )
    
    async def _cache_summary(self, paper: Paper, summary: StructuredSummary) -> None:
        """Cache the generated summary in the paper document."""
        paper.cached_summary = summary.model_dump(exclude={"cached"})
        paper.summary_generated_at = datetime.utcnow()
        await paper.save()
        logger.info(f"Cached summary for paper {paper.id}")
