from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from auth import require_admin
from models import CreateRoleRequest, UpdateRoleRequest
from permissions import (
    ALL_PERMISSIONS,
    PERMISSION_GROUPS,
    normalize_role_key,
    validate_permissions,
)

router = APIRouter()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _serialize_role(doc: dict, user_count: int = 0) -> dict:
    key = doc["key"]
    perms = list(ALL_PERMISSIONS) if key == "admin" else list(doc.get("permissions") or [])
    return {
        "id": str(doc["_id"]),
        "key": key,
        "name": doc.get("name") or key.replace("_", " ").title(),
        "description": doc.get("description") or "",
        "permissions": perms,
        "is_system": bool(doc.get("is_system", False) or key in ("admin", "manager")),
        "user_count": user_count,
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
    }


async def _find_role(db, role_id_or_key: str) -> dict | None:
    try:
        oid = ObjectId(role_id_or_key)
        doc = await db.roles.find_one({"_id": oid})
        if doc:
            return doc
    except Exception:
        pass
    return await db.roles.find_one({"key": role_id_or_key.strip().lower()})


@router.get("/admin/permissions", tags=["admin"])
async def get_permission_catalog(user=Depends(require_admin)):
    return {
        "groups": PERMISSION_GROUPS,
        "all": ALL_PERMISSIONS,
    }


@router.get("/admin/roles", tags=["admin"])
async def list_roles(user=Depends(require_admin)):
    from server import db

    roles = await db.roles.find({}).sort([("is_system", -1), ("created_at", 1)]).to_list(200)
    pipeline = [{"$group": {"_id": "$role", "count": {"$sum": 1}}}]
    counts = {r["_id"]: r["count"] async for r in db.users.aggregate(pipeline)}
    return [_serialize_role(r, counts.get(r["key"], 0)) for r in roles]


@router.post("/admin/roles", tags=["admin"])
async def create_role(body: CreateRoleRequest, user=Depends(require_admin)):
    from server import db

    name = (body.name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Role name is required")

    key = normalize_role_key(body.key or name)
    if not key:
        raise HTTPException(status_code=400, detail="Valid role key is required")
    if key in ("admin", "superadmin", "root"):
        raise HTTPException(status_code=400, detail=f"Role key '{key}' is reserved")

    existing = await db.roles.find_one({"key": key})
    if existing:
        raise HTTPException(status_code=400, detail=f"Role '{key}' already exists")

    try:
        perms = validate_permissions(body.permissions)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    now = _now()
    doc = {
        "key": key,
        "name": name,
        "description": (body.description or "").strip(),
        "permissions": perms,
        "is_system": False,
        "created_at": now,
        "updated_at": now,
    }
    res = await db.roles.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_role(doc, 0)


@router.patch("/admin/roles/{role_id}", tags=["admin"])
async def update_role(role_id: str, body: UpdateRoleRequest, user=Depends(require_admin)):
    from server import db

    existing = await _find_role(db, role_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Role not found")

    upd = {}
    if body.name is not None:
        name = body.name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Role name cannot be empty")
        upd["name"] = name

    if body.description is not None:
        upd["description"] = body.description.strip()

    if body.permissions is not None:
        if existing["key"] == "admin":
            upd["permissions"] = list(ALL_PERMISSIONS)
        else:
            try:
                upd["permissions"] = validate_permissions(body.permissions)
            except ValueError as exc:
                raise HTTPException(status_code=400, detail=str(exc))

    if upd:
        upd["updated_at"] = _now()
        await db.roles.update_one({"_id": existing["_id"]}, {"$set": upd})

    updated = await db.roles.find_one({"_id": existing["_id"]})
    count = await db.users.count_documents({"role": updated["key"]})
    return _serialize_role(updated, count)


@router.delete("/admin/roles/{role_id}", tags=["admin"])
async def delete_role(role_id: str, user=Depends(require_admin)):
    from server import db

    existing = await _find_role(db, role_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Role not found")

    if existing.get("is_system") or existing["key"] in ("admin", "manager"):
        raise HTTPException(status_code=400, detail="System roles (admin and manager) cannot be deleted")

    assigned = await db.users.count_documents({"role": existing["key"]})
    if assigned > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete role '{existing['name']}' while {assigned} user(s) are assigned to it. Reassign those users first.",
        )

    await db.roles.delete_one({"_id": existing["_id"]})
    return {"ok": True}
