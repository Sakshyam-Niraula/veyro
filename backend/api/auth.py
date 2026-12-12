import hmac
import os
import time
from collections import defaultdict, deque
from threading import Lock

import jwt
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/auth", tags=["authentication"])
_attempts: dict[str, deque[float]] = defaultdict(deque)
_attempts_lock = Lock()
COOKIE_NAME = "veyro_session"


class LoginPayload(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)


def _settings() -> tuple[str, str, str]:
    secret = os.getenv("VEYRO_AUTH_SECRET", "")
    email = os.getenv("VEYRO_ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("VEYRO_ADMIN_PASSWORD", "")
    if len(secret) < 32 or not email or len(password) < 12:
        raise HTTPException(status_code=503, detail="Authentication is not configured on this server.")
    return secret, email, password


@router.post("/login")
def login(payload: LoginPayload, request: Request, response: Response):
    secret, admin_email, admin_password = _settings()
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    with _attempts_lock:
        attempts = _attempts[client_ip]
        while attempts and now - attempts[0] > 300:
            attempts.popleft()
        if len(attempts) >= 10:
            raise HTTPException(status_code=429, detail="Too many login attempts. Try again in five minutes.")
        attempts.append(now)

    valid_email = hmac.compare_digest(payload.email.strip().lower(), admin_email)
    valid_password = hmac.compare_digest(payload.password, admin_password)
    if not (valid_email and valid_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = jwt.encode(
        {"sub": admin_email, "iss": "veyro", "iat": int(now), "exp": int(now) + 86400},
        secret,
        algorithm="HS256",
    )
    production = os.getenv("VEYRO_ENV", "development").lower() == "production"
    response.set_cookie(COOKIE_NAME, token, max_age=86400, httponly=True, secure=production,
                        samesite="none" if production else "lax", path="/")
    with _attempts_lock:
        _attempts.pop(client_ip, None)
    return {"authenticated": True, "email": admin_email}


@router.post("/logout")
def logout(response: Response):
    production = os.getenv("VEYRO_ENV", "development").lower() == "production"
    response.delete_cookie(COOKIE_NAME, path="/", httponly=True, secure=production,
                           samesite="none" if production else "lax")
    return {"authenticated": False}


@router.get("/me")
def current_user(request: Request):
    return {"email": request.state.veyro_user}
