"""Authentication and authorization.

JWT (HS256, short-lived access + rotating refresh stored hashed in DB),
bcrypt password hashing, role-based access control (admin > operator > viewer).
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import User
from app.db.session import get_db

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def create_access_token(user: User) -> str:
    s = get_settings()
    payload = {
        "sub": user.id,
        "email": user.email,
        "role": user.role,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=s.access_token_ttl_minutes),
    }
    return jwt.encode(payload, s.jwt_secret, algorithm=s.jwt_algorithm)


def create_refresh_token() -> tuple[str, str]:
    """Returns (presented_token, stored_hash). Refresh tokens are single-use:
    stored hashed (SHA-256) so a leak of the DB does not leak usable tokens."""
    s = get_settings()
    raw = uuid.uuid4().hex
    import hashlib

    stored = hashlib.sha256(raw.encode()).hexdigest()
    return raw, stored


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency: validates the Bearer token, returns the user."""
    s = get_settings()
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(credentials.token, s.jwt_secret, algorithms=[s.jwt_algorithm])
    except jwt.PyJWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {e}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from e
    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not an access token")
    user = db.get(User, payload["sub"])
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not active")
    return user


def require_role(*roles: str):
    """Dependency factory: allow if the user holds any of the given roles.

    admin inherits operator; operator inherits viewer.
    """
    hierarchy = {"admin": 3, "operator": 2, "viewer": 1}

    def checker(user: User = Depends(get_current_user)) -> User:
        user_level = hierarchy.get(user.role, 0)
        required = min(hierarchy.get(r, 0) for r in roles)
        if user_level < required:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return user

    return checker


def ensure_bootstrap_admin(db: Session) -> User:
    """Create the dev admin user if the table is empty. Dev-only convenience."""
    s = get_settings()
    admin = db.scalar(select(User).where(User.email == s.bootstrap_admin_email))
    if admin is None:
        admin = User(
            email=s.bootstrap_admin_email,
            full_name="Voxera Admin",
            hashed_password=hash_password(s.bootstrap_admin_password),
            role="admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
    return admin


ROLE_ORDER = {"admin": 3, "operator": 2, "viewer": 1}


def has_role(user: User, role: str) -> bool:
    return ROLE_ORDER.get(user.role, 0) >= ROLE_ORDER.get(role, 0)
