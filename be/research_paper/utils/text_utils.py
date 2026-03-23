"""
Text processing utilities for cleaning and formatting text.
"""

import re
from typing import List


def clean_text(text: str) -> str:
    """
    Clean and normalize text by removing extra whitespace and special characters.
    
    Args:
        text: Raw text to clean
        
    Returns:
        Cleaned text
    """
    # Remove multiple spaces
    text = re.sub(r'\s+', ' ', text)
    
    # Remove leading/trailing whitespace
    text = text.strip()
    
    return text


def truncate_text(text: str, max_length: int = 200, suffix: str = "...") -> str:
    """
    Truncate text to a maximum length.
    
    Args:
        text: Text to truncate
        max_length: Maximum length
        suffix: Suffix to add if truncated
        
    Returns:
        Truncated text
    """
    if len(text) <= max_length:
        return text
    
    return text[:max_length - len(suffix)].strip() + suffix


def extract_arxiv_id(text: str) -> str:
    """
    Extract ArXiv ID from various formats.
    
    Args:
        text: Text containing ArXiv ID (URL or plain ID)
        
    Returns:
        Normalized ArXiv ID (e.g., "2301.12345")
        
    Examples:
        "https://arxiv.org/abs/2301.12345" -> "2301.12345"
        "2301.12345v2" -> "2301.12345"
        "2301.12345" -> "2301.12345"
    """
    # Extract from URL
    url_match = re.search(r'arxiv\.org/abs/(\d+\.\d+)', text)
    if url_match:
        return url_match.group(1)
    
    # Extract from plain ID (remove version if present)
    id_match = re.search(r'(\d+\.\d+)', text)
    if id_match:
        return id_match.group(1)
    
    return text


def split_into_sentences(text: str) -> List[str]:
    """
    Split text into sentences.
    
    Args:
        text: Text to split
        
    Returns:
        List of sentences
    """
    # Simple sentence splitting (can be improved with NLTK)
    sentences = re.split(r'[.!?]+', text)
    return [s.strip() for s in sentences if s.strip()]


def count_words(text: str) -> int:
    """
    Count words in text.
    
    Args:
        text: Text to count words in
        
    Returns:
        Number of words
    """
    return len(text.split())


def extract_section_name(text: str) -> str:
    """
    Extract section name from heading text.
    
    Args:
        text: Heading text (e.g., "1. Introduction" or "2.1 Related Work")
        
    Returns:
        Clean section name (e.g., "Introduction" or "Related Work")
    """
    # Remove numbering (e.g., "1.", "2.1", "II.")
    text = re.sub(r'^[\d\.\s]+|^[IVX]+\.?\s*', '', text)
    return text.strip()


def normalize_whitespace(text: str) -> str:
    """
    Normalize all whitespace to single spaces.
    
    Args:
        text: Text with irregular whitespace
        
    Returns:
        Text with normalized whitespace
    """
    return ' '.join(text.split())


def remove_urls(text: str) -> str:
    """
    Remove URLs from text.
    
    Args:
        text: Text containing URLs
        
    Returns:
        Text with URLs removed
    """
    return re.sub(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', '', text)


def extract_email(text: str) -> List[str]:
    """
    Extract email addresses from text.
    
    Args:
        text: Text containing emails
        
    Returns:
        List of email addresses
    """
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    return re.findall(email_pattern, text)
