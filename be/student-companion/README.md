# Smart Study Companion

## Project Overview
An AI-powered Smart Study Companion that generates comprehensive educational material for any topic. Built for the WiBD GenAI Hackathon 2026.

## Features
- **Educational Explanations**: Child-friendly overviews of complex topics (10-year-old level).
- **Flashcards**: Interactive Q&A pairs for active recall.
- **Quizzes**: Multiple-choice questions with instant feedback.
- **Study Tips**: Actionable strategies for better learning.

## Tech Stack
- **Backend**: FastAPI (Python)
- **AI Engine**: Groq API (Llama 3.3 70B Versatile)
- **Validation**: Pydantic
- **Environment**: Python-dotenv

## Setup Instructions

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure Environment**
   Create a `.env` file with your Groq API key:
   ```env
   GROQ_API_KEY=your_api_key_here
   ```

3. **Run the Application**
   ```bash
   python -m uvicorn main:app --reload
   ```

4. **Test the API**
   Use curl or Postman:
   ```bash
   curl -X POST http://localhost:8000/generate-study-material \
     -H "Content-Type: application/json" \
     -d '{"topic": "Solar System"}'
   ```

## Repository Structure
- `main.py`: Core FastAPI application
- `requirements.txt`: Python dependencies
- `.env`: API key configuration (excluded from git)

## Submission Declaration
This project was developed as part of **WiBD GenAI Hackathon 2026**.
