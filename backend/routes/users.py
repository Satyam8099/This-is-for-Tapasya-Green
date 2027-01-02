from fastapi import APIRouter, HTTPException, Depends, Response
from bson import ObjectId
from datetime import datetime, timezone

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    require_admin,
    enrich_user_with_role,
)
from models import LoginRequest, ChangePasswordRequest, CreateUserRequest, UpdateUserRequest
from permissions import normalize_role_key

router = APIRouter()


def _now():
    return datetime.now(timezone.utc).isoformat()


def _clean_user(u: dict, role_names: dict | None = None) -> dict:
    role_key = u.get("role", "manager")
    role_name = u.get("role_name") or (role_names or {}).get(role_key) or role_key.replace("_", " ").title()
    data = {
        "id": str(u["_id"]),
        "email": u["email"],
        "name": u.get("name", "Admin"),
        "role": role_key,
        "role_name": role_name,
        "created_at": u.get("created_at"),
    }
    if "permissions" in u:
        data["permissions"] = list(u.get("permissions") or [])
    if "is_admin" in u:
        data["is_admin"] = bool(u.get("is_admin"))
    return data


async def _validate_role_exists(db, raw_role: str) -> str:
    role_key = normalize_role_key(raw_role)
    if not role_key:
        raise HTTPException(status_code=400, detail="Role is required")
    existing = await db.roles.find_one({"key": role_key})
    if not existing:
        raise HTTPException(status_code=400, detail=f"Role '{role_key}' does not exist")
    return role_key


# ------ Auth ------
@router.post("/auth/login")
async def login(body: LoginRequest):
    from server import db
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    await enrich_user_with_role(db, user)
    token = create_access_token(str(user["_id"]), user["email"], user["role"])
    return {"token": token, "user": _clean_user(user)}


@router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return {**user, "id": user["_id"]}


@router.post("/auth/change-password")
async def change_password(body: ChangePasswordRequest, user=Depends(get_current_user)):
    from server import db
    full = await db.users.find_one({"_id": ObjectId(user["_id"] if isinstance(user["_id"], str) else user["_id"])})
    if not full or not verify_password(body.old_password, full.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one({"_id": full["_id"]}, {"$set": {"password_hash": hash_password(body.new_password)}})
    return {"ok": True}


# ------ Users management (admin only) ------
@router.get("/admin/users")
async def list_users(user=Depends(require_admin)):
    from server import db
    roles = await db.roles.find({}).to_list(200)
    role_names = {r["key"]: r.get("name", r["key"]) for r in roles}
    docs = await db.users.find({}).sort("created_at", -1).to_list(200)
    return [_clean_user(u, role_names) for u in docs]


@router.post("/admin/users")
async def create_user(body: CreateUserRequest, user=Depends(require_admin)):
    from server import db
    email = body.email.lower().strip()
    role_key = await _validate_role_exists(db, body.role)
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already in use")
    if not body.password or len(body.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    doc = {
        "email": email,
        "password_hash": hash_password(body.password),
        "name": (body.name or "").strip() or email.split("@")[0].title(),
        "role": role_key,
        "created_at": _now(),
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    role_doc = await db.roles.find_one({"key": role_key})
    return _clean_user(doc, {role_key: (role_doc or {}).get("name", role_key)})


@router.patch("/admin/users/{uid}")
async def update_user(uid: str, body: UpdateUserRequest, user=Depends(require_admin)):
    from server import db
    try:
        oid = ObjectId(uid)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user id")
    upd = {}
    if body.role is not None:
        role_key = await _validate_role_exists(db, body.role)
        if uid == user["_id"] and role_key != "admin":
            raise HTTPException(status_code=400, detail="You cannot remove your own admin role")
        upd["role"] = role_key
    if body.name is not None:
        upd["name"] = body.name.strip()
    if body.password:
        if len(body.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        upd["password_hash"] = hash_password(body.password)
    if not upd:
        return {"ok": True}
    r = await db.users.update_one({"_id": oid}, {"$set": upd})
    if r.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True}


@router.delete("/admin/users/{uid}")
async def delete_user(uid: str, user=Depends(require_admin)):
    from server import db
    if uid == user["_id"]:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")
    try:
        oid = ObjectId(uid)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user id")
    r = await db.users.delete_one({"_id": oid})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True}
