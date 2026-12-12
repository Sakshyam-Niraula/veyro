from contextlib import asynccontextmanager
import os

import jwt
from jwt import InvalidTokenError
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.auth import router as auth_router
from api.routes import router
from database.db import init_db
from services.job_manager import job_manager


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if len(os.getenv("VEYRO_AUTH_SECRET", "")) < 32:
        raise RuntimeError("Set VEYRO_AUTH_SECRET to a random value of at least 32 characters.")
    if not os.getenv("VEYRO_ADMIN_EMAIL") or len(os.getenv("VEYRO_ADMIN_PASSWORD", "")) < 12:
        raise RuntimeError("Set VEYRO_ADMIN_EMAIL and VEYRO_ADMIN_PASSWORD (at least 12 characters).")
    init_db()
    job_manager.recover_interrupted_jobs()
    yield


app = FastAPI(
    title="VEYRO Studio API",
    description="Private AI-assisted video clipping studio",
    version="1.3.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

allowed_origins = os.getenv("VEYRO_CORS_ORIGINS", "").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins if o.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def authenticate_api(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/") and path not in ("/api/health", "/api/auth/login") and request.method != "OPTIONS":
        secret = os.getenv("VEYRO_AUTH_SECRET", "")
        if len(secret) < 32:
            return JSONResponse(status_code=503, content={"detail": "Authentication is not configured."})
        auth = request.headers.get("Authorization", "")
        scheme, _, token = auth.partition(" ")
        if scheme.lower() != "bearer" or not token:
            return JSONResponse(status_code=401, content={"detail": "Authentication required."})
        try:
            claims = jwt.decode(token, secret, algorithms=["HS256"], issuer="veyro", options={"require": ["exp", "iat", "sub", "iss"]})
            expected_email = os.getenv("VEYRO_ADMIN_EMAIL", "").strip().lower()
            if not claims.get("sub") or claims["sub"] != expected_email:
                raise InvalidTokenError("Invalid account")
            request.state.veyro_user = claims["sub"]
        except InvalidTokenError:
            return JSONResponse(status_code=401, content={"detail": "Session expired or invalid. Please sign in again."})
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store"
    if os.getenv("VEYRO_ENV", "development").lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


app.include_router(auth_router)
app.include_router(router)


@app.get("/")
def root():
    return {"name": "VEYRO Studio API", "tagline": "Create Without Limits.", "health": "/api/health"}
