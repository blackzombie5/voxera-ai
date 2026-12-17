"""Auth endpoints: login, refresh, me, and staff management (admin)."""
from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import RefreshRecord, User
from app.db.session import get_db
from app.schemas import (
    CreateStaffUser,
    LoginRequest,
    RefreshRequest,
    TokenPair,
    UserOut,
)
from app.services.auth import (
    create_access_token,
    create_refresh_token,
    get_current_user,
    hash_password,
    require_role,
    verify_password,
)

router = APIRouter(tags=["auth"])


def _store_refresh(db: Session, user_id: str, presented: str, stored_hash: str) -> None:
    s = get_settings()
    db.add(
        RefreshRecord(
            user_id=user_id,
            token_hash=stored_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=s.refresh_token_ttl_days),
        )
    )


@router.post("/login", response_model=TokenPair)
def login(body: LoginRequest, db: Session = Depends(get_db)) -> TokenPair:
    user = db.scalar(select(User).where(User.email == body.email.strip()))
    if user is None or not user.is_active or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    access = create_access_token(user)
    presented, stored_hash = create_refresh_token()
    _store_refresh(db, user.id, presented, stored_hash)
    db.commit()
    return TokenPair(access_token=access, refresh_token=presented)


@router.post("/refresh", response_model=TokenPair)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)) -> TokenPair:
    """Rotate a single-use refresh token; returns a fresh pair."""
    s = get_settings()
    token_hash = hashlib.sha256(body.refresh_token.strip().encode()).hexdigest()
    rec = db.scalar(
        select(RefreshRecord).where(
            RefreshRecord.token_hash == token_hash,
            RefreshRecord.revoked.is_(False),
        )
    )
    if rec is None or rec.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token invalid or expired")
    user = db.get(User, rec.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not active")

    rec.revoked = True  # single-use: old token is now dead
    access = create_access_token(user)
    new_presented, new_hash = create_refresh_token()
    _store_refresh(db, user.id, new_presented, new_hash)
    db.commit()
    return TokenPair(access_token=access, refresh_token=new_presented)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_staff(
    body: CreateStaffUser,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> User:
    existing = db.scalar(select(User).where(User.email == body.email.strip()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already in use")
    u = User(
        email=body.email.strip(),
        full_name=body.full_name,
        hashed_password=hash_password(body.password),
        role=body.role,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return u


@router.get("/users", response_model=list[UserOut])
def list_staff(
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> list[User]:
    return list(db.execute(select(User).order_by(User.email)).scalars())
