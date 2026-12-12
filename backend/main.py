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
    version="1.2.0",
    lifespan=lifespan,
    docs_url=None if os.getenv("VEYRO_ENV", "development").lower() == "production" else "/docs",
    redoc_url=None if os.getenv("VEYRO_ENV", "development").lower() == "production" else "/redoc",
    openapi_url=None if os.getenv("VEYRO_ENV", "development").lower() == "production" else "/openapi.json",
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

@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store"
    if os.getenv("VEYRO_ENV", "development").lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


app.include_router(router)


@app.get("/")
def root():
    return {
        "name": "VEYRO Studio API",
        "tagline": "Create Without Limits.",
        "docs": "/docs",
        "health": "/api/health",
    }
