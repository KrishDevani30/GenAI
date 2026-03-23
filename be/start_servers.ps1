$be_path = "C:\Users\yashb\OneDrive\Documents\Umang\be"

Start-Process pwsh -ArgumentList "-NoExit -Command `"`$env:PYTHONPATH='$be_path'; cd chatbot; python -m uvicorn main:app --port 8000 --reload`""
Start-Process pwsh -ArgumentList "-NoExit -Command `"`$env:PYTHONPATH='$be_path'; cd student-companion; python -m uvicorn main:app --port 8001 --reload`""
Start-Process pwsh -ArgumentList "-NoExit -Command `"`$env:PYTHONPATH='$be_path'; cd research_paper; python -m uvicorn main:app --port 8002 --reload`""

Write-Host "Started all three backend services in new windows!"
