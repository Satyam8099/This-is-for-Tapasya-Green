"""MongoDB GridFS storage helpers for images, PDFs, and document uploads."""
import io
from bson import ObjectId
from gridfs.errors import NoFile
from motor.motor_asyncio import AsyncIOMotorGridFSBucket

APP_NAME = "prochem-tapasya"
BUCKET_NAME = "media"


def get_bucket(db) -> AsyncIOMotorGridFSBucket:
    return AsyncIOMotorGridFSBucket(db, bucket_name=BUCKET_NAME)


async def put_object(db, filename: str, data: bytes, content_type: str, metadata: dict | None = None) -> dict:
    """Store bytes in MongoDB GridFS and return {"file_id": str, "size": int}."""
    bucket = get_bucket(db)
    meta = {
        "content_type": content_type,
        **(metadata or {}),
    }
    grid_id = await bucket.upload_from_stream(
        filename,
        io.BytesIO(data),
        metadata=meta,
    )
    return {"file_id": str(grid_id), "size": len(data)}


async def get_object(db, file_id: str) -> tuple[bytes, str, str]:
    """Read bytes from MongoDB GridFS. Returns (content_bytes, content_type, filename)."""
    bucket = get_bucket(db)
    try:
        oid = ObjectId(file_id)
    except Exception as exc:
        raise FileNotFoundError(f"Invalid file id: {file_id}") from exc
    try:
        stream = await bucket.open_download_stream(oid)
        data = await stream.read()
        meta = stream.metadata or {}
        content_type = meta.get("content_type") or "application/octet-stream"
        filename = stream.filename or "file"
        return data, content_type, filename
    except NoFile as exc:
        raise FileNotFoundError(f"GridFS file not found: {file_id}") from exc


async def delete_object(db, file_id: str) -> bool:
    """Delete a file from MongoDB GridFS. Returns True if deleted."""
    bucket = get_bucket(db)
    try:
        oid = ObjectId(file_id)
    except Exception:
        return False
    try:
        await bucket.delete(oid)
        return True
    except NoFile:
        return False
