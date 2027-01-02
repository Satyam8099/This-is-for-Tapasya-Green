"""Admin file uploads (MongoDB GridFS) + media library + public file serving."""
import re
import uuid
from datetime import datetime, timezone
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile

from auth import require_permission
from storage import APP_NAME, delete_object, get_object, put_object

router = APIRouter()

ALLOWED_TYPES = {
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "png": "image/png",
    "webp": "image/webp",
    "gif": "image/gif",
    "pdf": "application/pdf",
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xls": "application/vnd.ms-excel",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}
MAX_SIZE = 15 * 1024 * 1024  # 15 MB (MongoDB GridFS chunks files automatically)

_SAFE_FOLDER_RE = re.compile(r"[^a-z0-9_-]+")


def _sanitize_folder(folder: str | None) -> str:
    cleaned = _SAFE_FOLDER_RE.sub("-", (folder or "general").strip().lower()).strip("-")
    return cleaned or "general"


def _serialize_file(doc: dict) -> dict:
    return {
        "id": doc.get("id") or str(doc.get("_id")),
        "path": doc.get("storage_path"),
        "url": f"/api/files/{doc.get('storage_path')}",
        "original_filename": doc.get("original_filename", ""),
        "content_type": doc.get("content_type", "application/octet-stream"),
        "size": doc.get("size", 0),
        "folder": doc.get("folder", "general"),
        "created_at": doc.get("created_at"),
    }


@router.post("/admin/uploads", tags=["admin"])
async def upload_file(
    file: UploadFile = File(...),
    folder: str = Form("products"),
    staff=Depends(require_permission("media.upload")),
):
    from server import db

    original_name = (file.filename or "upload").strip()
    ext = original_name.rsplit(".", 1)[-1].lower() if "." in original_name else ""
    content_type = ALLOWED_TYPES.get(ext)
    if not content_type:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, WEBP, GIF, PDF, DOC/DOCX, or XLS/XLSX files are allowed",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(data) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 15 MB)")

    safe_folder = _sanitize_folder(folder)
    file_uuid = str(uuid.uuid4())
    storage_path = f"{APP_NAME}/{safe_folder}/{file_uuid}.{ext}"

    result = await put_object(
        db,
        filename=original_name,
        data=data,
        content_type=content_type,
        metadata={
            "storage_path": storage_path,
            "folder": safe_folder,
            "original_filename": original_name,
            "uploaded_by": staff.get("email", ""),
        },
    )

    doc = {
        "id": file_uuid,
        "gridfs_id": result["file_id"],
        "storage_path": storage_path,
        "folder": safe_folder,
        "original_filename": original_name,
        "content_type": content_type,
        "size": result["size"],
        "uploaded_by": staff.get("email", ""),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.files.insert_one(doc)
    return _serialize_file(doc)


@router.get("/admin/uploads", tags=["admin"])
async def list_uploads(
    kind: str | None = Query(None, description="image | pdf | document"),
    folder: str | None = Query(None),
    limit: int = Query(200, ge=1, le=500),
    staff=Depends(require_permission("media.view")),
):
    from server import db

    q: dict = {"is_deleted": False}
    if folder:
        q["folder"] = _sanitize_folder(folder)
    if kind == "image":
        q["content_type"] = {"$regex": "^image/"}
    elif kind == "pdf":
        q["content_type"] = "application/pdf"
    elif kind == "document":
        q["content_type"] = {"$not": {"$regex": "^image/"}}

    docs = await db.files.find(q).sort("created_at", -1).to_list(limit)
    return [_serialize_file(d) for d in docs]


@router.delete("/admin/uploads/{file_id}", tags=["admin"])
async def delete_upload(file_id: str, staff=Depends(require_permission("media.delete"))):
    from server import db

    record = await db.files.find_one({"id": file_id, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")

    gridfs_id = record.get("gridfs_id")
    if gridfs_id:
        await delete_object(db, gridfs_id)

    await db.files.update_one(
        {"_id": record["_id"]},
        {"$set": {"is_deleted": True, "deleted_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"ok": True}


@router.get("/files/{path:path}", tags=["public"])
async def serve_file(path: str, download: bool = Query(False)):
    from server import db

    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record or not record.get("gridfs_id"):
        raise HTTPException(status_code=404, detail="File not found")

    try:
        data, content_type, filename = await get_object(db, record["gridfs_id"])
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found in storage")

    display_name = record.get("original_filename") or filename or "file"
    safe_ascii = re.sub(r'[^A-Za-z0-9._-]+', "_", display_name)
    disposition = "attachment" if download else "inline"
    content_disposition = f'{disposition}; filename="{safe_ascii}"; filename*=UTF-8\'\'{quote(display_name)}'

    return Response(
        content=data,
        media_type=record.get("content_type", content_type),
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": content_disposition,
        },
    )
