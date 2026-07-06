from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.predict import router as predict_router
from routes.analytics import router as analytics_router

app = FastAPI(title="Bharat Crime Index API", version="4.0.0")
app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:5173","http://localhost:3000"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(predict_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")

@app.get("/")
def root(): return {"message": "Bharat Crime Index API running", "districts": 784}
