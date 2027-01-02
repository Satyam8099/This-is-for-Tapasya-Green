import os
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from fastapi import Depends, HTTPException, Header, status
from bson import ObjectId

JWT_ALG = "HS256"
ACCESS_TTL = timedelta(hours=12)


def _secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + ACCESS_TTL,
        "type": "access",
    }
    return jwt.encode(payload, _secret(), algorithm=JWT_ALG)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, _secret(), algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# Dependency factory - requires DB reference; wired in server.py via app.state.db
def get_db_dep():
    from server import get_db  # lazy import
    return get_db


async def resolve_user_role(db, role_key: str) -> dict:
    from permissions import ALL_PERMISSIONS, MANAGER_DEFAULT_PERMISSIONS

    key = (role_key or "").strip().lower()
    if key == "admin":
        role_doc = await db.roles.find_one({"key": "admin"})
        return {
            "key": "admin",
            "name": (role_doc or {}).get("name") or "Admin",
            "description": (role_doc or {}).get("description") or "Full unrestricted access including user and role management.",
            "permissions": list(ALL_PERMISSIONS),
            "is_admin": True,
        }

    role_doc = await db.roles.find_one({"key": key}) if key else None
    if role_doc:
        return {
            "key": role_doc["key"],
            "name": role_doc.get("name") or role_doc["key"].replace("_", " ").title(),
            "description": role_doc.get("description") or "",
            "permissions": list(role_doc.get("permissions") or []),
            "is_admin": False,
        }

    # Safe fallback if the manager role doc hasn't been seeded yet
    if key == "manager":
        return {
            "key": "manager",
            "name": "Manager",
            "description": "View-only access across the admin panel with permission to create and edit blog drafts.",
            "permissions": list(MANAGER_DEFAULT_PERMISSIONS),
            "is_admin": False,
        }

    # Unknown/deleted role gets no permissions
    return {
        "key": key,
        "name": key.replace("_", " ").title() if key else "No Role",
        "description": "",
        "permissions": [],
        "is_admin": False,
    }


async def enrich_user_with_role(db, user: dict) -> dict:
    role_info = await resolve_user_role(db, user.get("role", ""))
    user["role"] = role_info["key"]
    user["role_name"] = role_info["name"]
    user["role_description"] = role_info["description"]
    user["permissions"] = role_info["permissions"]
    user["is_admin"] = role_info["is_admin"]
    return user


async def get_current_user(authorization: str = Header(default="")) -> dict:
    from server import db as _db

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization[7:]
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")
    try:
        uid = ObjectId(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token subject")
    user = await _db.users.find_one({"_id": uid})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    user["_id"] = str(user["_id"])
    user.pop("password_hash", None)
    return await enrich_user_with_role(_db, user)


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if not user.get("is_admin") and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


async def require_staff(user: dict = Depends(get_current_user)) -> dict:
    if user.get("is_admin") or user.get("role") == "admin" or bool(user.get("permissions")):
        return user
    raise HTTPException(status_code=403, detail="Staff access required")


def require_permission(perm: str):
    async def _dep(user: dict = Depends(get_current_user)) -> dict:
        if user.get("is_admin") or user.get("role") == "admin":
            return user
        if perm in (user.get("permissions") or []):
            return user
        raise HTTPException(status_code=403, detail=f"Permission denied: requires '{perm}'")
    return _dep


def require_any_permission(*perms: str):
    async def _dep(user: dict = Depends(get_current_user)) -> dict:
        if user.get("is_admin") or user.get("role") == "admin":
            return user
        user_perms = set(user.get("permissions") or [])
        if any(p in user_perms for p in perms):
            return user
        raise HTTPException(status_code=403, detail=f"Permission denied: requires one of {', '.join(perms)}")
    return _dep
