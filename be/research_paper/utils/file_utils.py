"""
File handling utilities for PDF uploads and management.
"""

import os
import hashlib
import aiofiles
from pathlib import Path
from typing import Optional
from fastapi import UploadFile, HTTPException
from loguru import logger

from research_paper.config.settings import settings


async def save_upload_file(upload_file: UploadFile, destination: Path) -> int:
    """
    Save an uploaded file to disk asynchronously.
    
    Args:
        upload_file: FastAPI UploadFile object
        destination: Path where file should be saved
        
    Returns:
        File size in bytes
        
    Raises:
        HTTPException: If file save fails
    """
    try:
        # Ensure directory exists
        destination.parent.mkdir(parents=True, exist_ok=True)
        
        # Write file in chunks
        file_size = 0
        async with aiofiles.open(destination, 'wb') as f:
            while chunk := await upload_file.read(8192):  # 8KB chunks
                await f.write(chunk)
                file_size += len(chunk)
        
        logger.info(f"Saved file to {destination} ({file_size} bytes)")
        return file_size
        
    except Exception as e:
        logger.error(f"Failed to save file {destination}: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save file: {str(e)}"
        )


async def calculate_file_hash(file_path: Path) -> str:
    """
    Calculate MD5 hash of a file for deduplication.
    
    Args:
        file_path: Path to the file
        
    Returns:
        MD5 hash as hex string
    """
    md5_hash = hashlib.md5()
    
    async with aiofiles.open(file_path, 'rb') as f:
        while chunk := await f.read(8192):
            md5_hash.update(chunk)
    
    return md5_hash.hexdigest()


def validate_file_extension(filename: str) -> bool:
    """
    Validate that file has an allowed extension.
    
    Args:
        filename: Name of the file
        
    Returns:
        True if extension is allowed
    """
    extension = filename.split('.')[-1].lower()
    return extension in settings.allowed_extensions


def validate_file_size(file_size: int) -> bool:
    """
    Validate that file size is within limits.
    
    Args:
        file_size: Size of file in bytes
        
    Returns:
        True if size is acceptable
    """
    return file_size <= settings.max_file_size_bytes


async def delete_file(file_path: str) -> bool:
    """
    Delete a file from disk.
    
    Args:
        file_path: Path to file to delete
        
    Returns:
        True if deleted successfully
    """
    try:
        path = Path(file_path)
        if path.exists():
            path.unlink()
            logger.info(f"Deleted file: {file_path}")
            return True
        return False
    except Exception as e:
        logger.error(f"Failed to delete file {file_path}: {str(e)}")
        return False


def get_upload_path(filename: str) -> Path:
    """
    Generate a unique upload path for a file.
    
    Args:
        filename: Original filename
        
    Returns:
        Path object for the upload destination
    """
    # Create upload directory if it doesn't exist
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    # Generate unique filename with timestamp
    from datetime import datetime
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    name, ext = os.path.splitext(filename)
    unique_filename = f"{name}_{timestamp}{ext}"
    
    return upload_dir / unique_filename


def get_file_size_mb(file_size_bytes: int) -> float:
    """
    Convert file size from bytes to megabytes.
    
    Args:
        file_size_bytes: File size in bytes
        
    Returns:
        File size in MB (rounded to 2 decimals)
    """
    return round(file_size_bytes / (1024 * 1024), 2)
