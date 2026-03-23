from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from groq import Groq
from dotenv import load_dotenv
import os
import json

# Load environment variables
load_dotenv()

# Configure Groq AI
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in environment variables")

client = Groq(api_key=GROQ_API_KEY)

# Initialize FastAPI app
app = FastAPI(
    title="Smart Study Companion API",
    description="AI-powered study material generator using Groq (Llama 3)",
    version="1.0.0"
)

# CORS middleware for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Models
class TopicRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200, description="The topic to generate study material for")
    chat_history: Optional[List[Dict[str, str]]] = Field(default=None, description="Prior conversation turns")

class Flashcard(BaseModel):
    question: str
    answer: str

class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(..., min_items=4, max_items=4)
    correct_index: int = Field(..., ge=0, le=3)
    feedback: str

class StudyMaterialResponse(BaseModel):
    explanation: str
    flashcards: List[Flashcard] = Field(..., min_items=5, max_items=6)
    quiz: List[QuizQuestion] = Field(..., min_items=5, max_items=5)
    tips: List[str] = Field(..., min_items=3, max_items=5)

# System prompt for Groq
SYSTEM_PROMPT = """You are a helpful AI Tutor. For any topic given, explain it as if to a 10-year-old. 
Provide 5 high-quality MCQs and 5-6 flashcards. Ensure the response is valid JSON.

Your response MUST be a valid JSON object with the following structure:
{
    "explanation": "Start with [EXPLANATION] tag followed by a child-friendly overview of the topic",
    "flashcards": [
        {"question": "Question text", "answer": "Answer text"}
        // 5-6 flashcards total
    ],
    "quiz": [
        {
            "question": "Question text",
            "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
            "correct_index": 0,
            "feedback": "Explanation of why this is correct"
        }
        // Exactly 5 quiz questions
    ],
    "tips": [
        "Study tip 1",
        "Study tip 2",
        "Study tip 3"
        // 3-5 actionable study strategies
    ]
}

IMPORTANT:
- The explanation MUST start with [EXPLANATION] tag
- Provide exactly 5 quiz questions
- Provide 5-6 flashcards
- Provide 3-5 study tips
- correct_index must be 0, 1, 2, or 3
- Make content age-appropriate and engaging for children
- Return ONLY valid JSON, no additional text
"""

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "message": "Smart Study Companion API is running (Groq Backend)",
        "version": "1.0.0"
    }

@app.post("/generate-study-material", response_model=StudyMaterialResponse)
async def generate_study_material(request: TopicRequest):
    """
    Generate comprehensive study material for a given topic.
    
    Args:
        request: TopicRequest containing the topic string
        
    Returns:
        StudyMaterialResponse with explanation, flashcards, quiz, and tips
        
    Raises:
        HTTPException: If API call fails or response is invalid
    """
    try:
        # Build messages list with optional history
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        
        # Insert prior conversation turns (last 6 = 3 back-and-forth)
        if request.chat_history:
            for msg in request.chat_history[-6:]:
                messages.append({"role": msg["role"], "content": msg["content"]})
        
        messages.append({
            "role": "user",
            "content": f"Generate comprehensive study material for the topic: {request.topic}. Ensure output is strictly JSON."
        })
        
        # Generate content using Groq
        chat_completion = client.chat.completions.create(
            messages=messages,
            model="openai/gpt-oss-120b",
            temperature=0.7,
            max_tokens=8000,
            top_p=1,
            stop=None,
            stream=False,
            response_format={"type": "json_object"}
        )
        
        # Extract and parse JSON response
        response_text = chat_completion.choices[0].message.content
        
        # Parse JSON
        try:
            study_data = json.loads(response_text)
        except json.JSONDecodeError as e:
            # Fallback for lenient parsing if JSON is slightly malformed
            raise HTTPException(
                status_code=500,
                detail=f"Failed to parse AI response as JSON: {str(e)}"
            )
        
        # Validate and return using Pydantic model
        return StudyMaterialResponse(**study_data)
        
    except HTTPException:
        raise
    except Exception as e:
        # Handle API timeouts and other errors
        error_message = str(e)
        if "timeout" in error_message.lower():
            raise HTTPException(
                status_code=504,
                detail="Request timeout: The AI service took too long to respond. Please try again."
            )
        elif "rate limit" in error_message.lower():
             raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded. Please try again later."
            )
        else:
            raise HTTPException(
                status_code=500,
                detail=f"An error occurred while generating study material: {error_message}"
            )

# Response models for individual endpoints
class ExplanationResponse(BaseModel):
    explanation: str

class FlashcardsResponse(BaseModel):
    flashcards: List[Flashcard]

class QuizResponse(BaseModel):
    quiz: List[QuizQuestion]

# System prompts for individual endpoints
EXPLANATION_PROMPT = """You are a helpful AI Tutor. Explain the given topic as if to a 10-year-old.
Your response MUST be valid JSON: {"explanation": "Your detailed, child-friendly explanation here"}
Make the explanation engaging, use examples, and keep it age-appropriate. Return ONLY valid JSON."""

FLASHCARDS_PROMPT = """You are a helpful AI Tutor. Create 5-6 flashcards for the given topic.
Your response MUST be valid JSON:
{
    "flashcards": [
        {"question": "Question text", "answer": "Answer text"}
    ]
}
Make flashcards clear, educational, and age-appropriate. Provide 5-6 flashcards. Return ONLY valid JSON."""

QUIZ_PROMPT = """You are a helpful AI Tutor. Create 5 multiple choice quiz questions for the given topic.
Your response MUST be valid JSON:
{
    "quiz": [
        {
            "question": "Question text",
            "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
            "correct_index": 0,
            "feedback": "Explanation of why this is correct"
        }
    ]
}
Provide exactly 5 questions. correct_index must be 0-3. Make questions age-appropriate. Return ONLY valid JSON."""

async def generate_content(prompt: str, system_prompt: str, max_tokens: int = 4000, chat_history: Optional[List[Dict[str, str]]] = None):
    """Helper function to generate content using Groq with optional chat history"""
    messages = [{"role": "system", "content": system_prompt}]
    
    # Insert prior conversation turns
    if chat_history:
        for msg in chat_history[-6:]:
            messages.append({"role": msg["role"], "content": msg["content"]})
    
    messages.append({"role": "user", "content": prompt})
    
    chat_completion = client.chat.completions.create(
        messages=messages,
        model="openai/gpt-oss-120b",
        temperature=0.7,
        max_tokens=max_tokens,
        top_p=1,
        stream=False,
        response_format={"type": "json_object"}
    )
    return json.loads(chat_completion.choices[0].message.content)

@app.post("/generate-explanation", response_model=ExplanationResponse)
async def generate_explanation(request: TopicRequest):
    """Generate only an explanation for a topic"""
    try:
        prompt = f"Explain this topic in detail: {request.topic}"
        data = await generate_content(prompt, EXPLANATION_PROMPT, 2000, request.chat_history)
        return ExplanationResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-flashcards", response_model=FlashcardsResponse)
async def generate_flashcards(request: TopicRequest):
    """Generate only flashcards for a topic"""
    try:
        prompt = f"Create flashcards for: {request.topic}"
        data = await generate_content(prompt, FLASHCARDS_PROMPT, 2000, request.chat_history)
        return FlashcardsResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-quiz", response_model=QuizResponse)
async def generate_quiz(request: TopicRequest):
    """Generate only quiz questions for a topic"""
    try:
        prompt = f"Create a quiz about: {request.topic}"
        data = await generate_content(prompt, QUIZ_PROMPT, 3000, request.chat_history)
        return QuizResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """Detailed health check endpoint"""
    return {
        "status": "healthy",
        "sys_configured": bool(GROQ_API_KEY),
        "backend": "Groq (Llama 3)",
        "api_version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
