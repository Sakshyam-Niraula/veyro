from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import router
from database.db import init_db
from services.job_manager import job_manager


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    job_manager.recover_interrupted_jobs()
    yield


app = FastAPI(
    title="VEYRO Studio API",
    description="Local AI-assisted creative production studio backend",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = os.getenv(
    "VEYRO_CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/")
def root():
    return {
        "name": "VEYRO Studio API",
        "tagline": "Create Without Limits.",
        "docs": "/docs",
        "health": "/api/health",
    }
