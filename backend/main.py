from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import ActionRequest
from ai_engine import run_ai_action

app = FastAPI(title="EurekaAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/action")
async def execute_action(request: ActionRequest):
    if not request.canvas.nodes and request.action not in ["ask"]:
        raise HTTPException(status_code=400, detail="Canvas is empty.")
    try:
        result = await run_ai_action(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health():
    return {"status": "ok"}
