"""
Global error handling middleware.
Catches exceptions and returns standardized error responses.
"""

from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from loguru import logger

from research_paper.schemas.paper import APIResponse


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """
    Handle HTTP exceptions and return standardized error response.
    
    Args:
        request: FastAPI request object
        exc: HTTP exception
        
    Returns:
        JSON response with error details
    """
    logger.error(f"HTTP error: {exc.status_code} - {exc.detail}")
    
    response = APIResponse.error_response(
        message=str(exc.detail),
        errors=[str(exc.detail)]
    )
    
    return JSONResponse(
        status_code=exc.status_code,
        content=response.model_dump()
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Handle Pydantic validation errors.
    
    Args:
        request: FastAPI request object
        exc: Validation error
        
    Returns:
        JSON response with validation errors
    """
    errors = []
    for error in exc.errors():
        field = " -> ".join(str(loc) for loc in error["loc"])
        message = error["msg"]
        errors.append(f"{field}: {message}")
    
    logger.error(f"Validation error: {errors}")
    
    response = APIResponse.error_response(
        message="Validation error",
        errors=errors
    )
    
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=response.model_dump()
    )


async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Handle all other exceptions.
    
    Args:
        request: FastAPI request object
        exc: Any exception
        
    Returns:
        JSON response with error details
    """
    logger.exception(f"Unhandled exception: {str(exc)}")
    
    response = APIResponse.error_response(
        message="Internal server error",
        errors=[str(exc)]
    )
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=response.model_dump()
    )
