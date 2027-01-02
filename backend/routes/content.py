from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from datetime import datetime, timezone

from auth import require_permission, require_any_permission
from permissions import has_permission

router = APIRouter()


def _now():
    return datetime.now(timezone.utc).isoformat()


def _serialize(doc):
    if not doc:
        return doc
    d = dict(doc)
    d["id"] = str(d.pop("_id"))
    return d


def _parse_oid(doc_id: str) -> ObjectId:
    try:
        return ObjectId(doc_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid document id")


def _ensure_create_or_edit(user: dict, existing: dict | None, resource: str):
    needed = f"{resource}.edit" if existing else f"{resource}.create"
    if not has_permission(user, needed):
        action = "edit" if existing else "create"
        raise HTTPException(status_code=403, detail=f"Permission denied: requires '{needed}' to {action} {resource}")


# ---------- Generic slug CRUD helpers ----------
async def _list(coll, q=None, sort_spec=None):
    from server import db
    cursor = db[coll].find(q or {})
    if sort_spec:
        cursor = cursor.sort(sort_spec)
    else:
        cursor = cursor.sort("created_at", -1)
    docs = await cursor.to_list(1000)
    return [_serialize(d) for d in docs]


async def _get_by_slug(coll, slug, extra_query=None):
    from server import db
    q = {"slug": slug}
    if extra_query:
        q.update(extra_query)
    d = await db[coll].find_one(q)
    if not d:
        raise HTTPException(status_code=404, detail=f"{coll[:-1]} not found")
    return _serialize(d)


async def _upsert_by_slug(coll, payload, user: dict | None = None, resource: str | None = None):
    from server import db
    slug = (payload.get("slug") or "").strip()
    if not slug:
        raise HTTPException(status_code=400, detail="slug required")
    existing = await db[coll].find_one({"slug": slug})
    if user and resource:
        _ensure_create_or_edit(user, existing, resource)
    clean = {k: v for k, v in payload.items() if k not in ("id", "_id")}
    clean["slug"] = slug
    clean["updated_at"] = _now()
    if existing:
        await db[coll].update_one({"_id": existing["_id"]}, {"$set": clean})
        return {"id": str(existing["_id"]), "created": False}
    clean["created_at"] = _now()
    res = await db[coll].insert_one(clean)
    return {"id": str(res.inserted_id), "created": True}


async def _delete_by_id(coll, doc_id):
    from server import db
    r = await db[coll].delete_one({"_id": _parse_oid(doc_id)})
    return {"ok": r.deleted_count == 1}


# ============ SITE BOOTSTRAP (single request for public site) ============
@router.get("/site-bootstrap", tags=["public"])
async def site_bootstrap():
    from server import db

    settings_doc = await db.settings.find_one({"_id": "site"})
    if settings_doc:
        settings_doc.pop("_id", None)
    else:
        settings_doc = {"contact": {}, "social": {}, "seo": {}}

    categories = await _list("categories", sort_spec=[("order", 1), ("created_at", 1)])
    products = await _list("products", sort_spec=[("order", 1), ("created_at", 1)])
    pages = await _list("pages", sort_spec=[("slug", 1)])
    blog = await _list("blog_posts", {"status": {"$ne": "draft"}}, sort_spec=[("date", -1), ("created_at", -1)])
    news = await _list("news_items", sort_spec=[("date", -1), ("created_at", -1)])
    events = await _list("events", sort_spec=[("date", 1), ("created_at", 1)])

    return {
        "settings": settings_doc,
        "categories": categories,
        "products": products,
        "pages": pages,
        "blog": blog,
        "news": news,
        "events": events,
    }


# ============ PRODUCTS ============
@router.get("/products", tags=["public"])
async def list_products():
    return await _list("products", sort_spec=[("order", 1), ("created_at", 1)])


@router.get("/products/{slug}", tags=["public"])
async def get_product(slug: str):
    return await _get_by_slug("products", slug)


@router.put("/admin/products", tags=["admin"])
async def upsert_product(
    payload: dict,
    staff=Depends(require_any_permission("products.create", "products.edit")),
):
    return await _upsert_by_slug("products", payload, user=staff, resource="products")


@router.delete("/admin/products/{doc_id}", tags=["admin"])
async def delete_product(doc_id: str, staff=Depends(require_permission("products.delete"))):
    return await _delete_by_id("products", doc_id)


# ============ CATEGORIES ============
@router.get("/categories", tags=["public"])
async def list_categories():
    return await _list("categories", sort_spec=[("order", 1), ("created_at", 1)])


@router.put("/admin/categories", tags=["admin"])
async def upsert_category(
    payload: dict,
    staff=Depends(require_any_permission("products.create", "products.edit")),
):
    return await _upsert_by_slug("categories", payload, user=staff, resource="products")


@router.delete("/admin/categories/{doc_id}", tags=["admin"])
async def delete_category(doc_id: str, staff=Depends(require_permission("products.delete"))):
    return await _delete_by_id("categories", doc_id)


# ============ BLOG ============
@router.get("/blog", tags=["public"])
async def list_blog():
    return await _list("blog_posts", {"status": {"$ne": "draft"}}, sort_spec=[("date", -1), ("created_at", -1)])


@router.get("/blog/{slug}", tags=["public"])
async def get_blog(slug: str):
    return await _get_by_slug("blog_posts", slug, {"status": {"$ne": "draft"}})


@router.get("/admin/blog", tags=["admin"])
async def admin_list_blog(staff=Depends(require_any_permission("blog.view", "blog.draft", "blog.publish"))):
    return await _list("blog_posts", sort_spec=[("date", -1), ("created_at", -1)])


@router.put("/admin/blog", tags=["admin"])
async def upsert_blog(
    payload: dict,
    staff=Depends(require_any_permission("blog.draft", "blog.publish")),
):
    from server import db

    slug = (payload.get("slug") or "").strip()
    if not slug:
        raise HTTPException(status_code=400, detail="slug required")

    can_publish = has_permission(staff, "blog.publish")
    existing = await db.blog_posts.find_one({"slug": slug})
    clean = {k: v for k, v in payload.items() if k not in ("id", "_id")}
    clean["slug"] = slug

    if not can_publish:
        # Draft-only users can never edit live/published posts or publish new ones.
        if existing and existing.get("status", "published") != "draft":
            raise HTTPException(
                status_code=403,
                detail="Your role can only create and edit blog drafts. Published posts cannot be modified.",
            )
        raw_status = str(clean.get("status") or "draft").strip().lower()
        if raw_status != "draft":
            raise HTTPException(
                status_code=403,
                detail="Your role can only save blog posts as drafts.",
            )
        clean["status"] = "draft"
    else:
        raw_status = str(clean.get("status") or "published").strip().lower()
        clean["status"] = raw_status if raw_status in ("draft", "published") else "published"

    clean["updated_at"] = _now()
    clean["updated_by"] = staff.get("email", "")
    if existing:
        await db.blog_posts.update_one({"_id": existing["_id"]}, {"$set": clean})
        return {"id": str(existing["_id"]), "created": False, "status": clean["status"]}

    clean["created_at"] = _now()
    clean["created_by"] = staff.get("email", "")
    res = await db.blog_posts.insert_one(clean)
    return {"id": str(res.inserted_id), "created": True, "status": clean["status"]}


@router.delete("/admin/blog/{doc_id}", tags=["admin"])
async def delete_blog(doc_id: str, staff=Depends(require_permission("blog.delete"))):
    return await _delete_by_id("blog_posts", doc_id)


@router.get("/blog-categories", tags=["public"])
async def list_blog_cats():
    return await _list("blog_categories")


@router.put("/admin/blog-categories", tags=["admin"])
async def upsert_blog_cat(payload: dict, staff=Depends(require_permission("blog.publish"))):
    return await _upsert_by_slug("blog_categories", payload)


@router.delete("/admin/blog-categories/{doc_id}", tags=["admin"])
async def delete_blog_cat(doc_id: str, staff=Depends(require_permission("blog.delete"))):
    return await _delete_by_id("blog_categories", doc_id)


# ============ NEWS & EVENTS ============
@router.get("/news", tags=["public"])
async def list_news():
    return await _list("news_items", sort_spec=[("date", -1), ("created_at", -1)])


@router.put("/admin/news", tags=["admin"])
async def upsert_news(
    payload: dict,
    staff=Depends(require_any_permission("news.create", "news.edit")),
):
    from server import db
    clean = {k: v for k, v in payload.items() if k != "_id"}
    doc_id = clean.pop("id", None)
    if doc_id:
        _id = _parse_oid(doc_id)
        existing = await db.news_items.find_one({"_id": _id})
        _ensure_create_or_edit(staff, existing, "news")
        clean["updated_at"] = _now()
        await db.news_items.update_one({"_id": _id}, {"$set": clean})
        return {"id": str(_id), "created": False}
    _ensure_create_or_edit(staff, None, "news")
    clean["created_at"] = _now()
    res = await db.news_items.insert_one(clean)
    return {"id": str(res.inserted_id), "created": True}


@router.delete("/admin/news/{doc_id}", tags=["admin"])
async def delete_news(doc_id: str, staff=Depends(require_permission("news.delete"))):
    return await _delete_by_id("news_items", doc_id)


@router.get("/events", tags=["public"])
async def list_events():
    return await _list("events", sort_spec=[("date", 1), ("created_at", 1)])


@router.put("/admin/events", tags=["admin"])
async def upsert_event(
    payload: dict,
    staff=Depends(require_any_permission("news.create", "news.edit")),
):
    from server import db
    clean = {k: v for k, v in payload.items() if k != "_id"}
    doc_id = clean.pop("id", None)
    if doc_id:
        _id = _parse_oid(doc_id)
        existing = await db.events.find_one({"_id": _id})
        _ensure_create_or_edit(staff, existing, "news")
        clean["updated_at"] = _now()
        await db.events.update_one({"_id": _id}, {"$set": clean})
        return {"id": str(_id), "created": False}
    _ensure_create_or_edit(staff, None, "news")
    clean["created_at"] = _now()
    res = await db.events.insert_one(clean)
    return {"id": str(res.inserted_id), "created": True}


@router.delete("/admin/events/{doc_id}", tags=["admin"])
async def delete_event(doc_id: str, staff=Depends(require_permission("news.delete"))):
    return await _delete_by_id("events", doc_id)


# ============ PAGES ============
@router.get("/pages/{slug}", tags=["public"])
async def get_page(slug: str):
    from server import db
    d = await db.pages.find_one({"slug": slug})
    if not d:
        return {"slug": slug, "seo": {}, "sections": {}}
    return _serialize(d)


@router.get("/admin/pages", tags=["admin"])
async def list_pages(staff=Depends(require_permission("pages.view"))):
    return await _list("pages", sort_spec=[("slug", 1)])


@router.put("/admin/pages", tags=["admin"])
async def upsert_page(
    payload: dict,
    staff=Depends(require_any_permission("pages.create", "pages.edit")),
):
    return await _upsert_by_slug("pages", payload, user=staff, resource="pages")


@router.delete("/admin/pages/{doc_id}", tags=["admin"])
async def delete_page(doc_id: str, staff=Depends(require_permission("pages.delete"))):
    return await _delete_by_id("pages", doc_id)


# ============ SETTINGS ============
@router.get("/settings", tags=["public"])
async def get_settings():
    from server import db
    d = await db.settings.find_one({"_id": "site"})
    if not d:
        return {"contact": {}, "social": {}, "seo": {}}
    d.pop("_id", None)
    return d


@router.put("/admin/settings", tags=["admin"])
async def update_settings(payload: dict, staff=Depends(require_permission("settings.edit"))):
    from server import db
    clean = {k: v for k, v in payload.items() if k not in ("_id", "id")}
    clean["updated_at"] = _now()
    await db.settings.update_one({"_id": "site"}, {"$set": clean}, upsert=True)
    return {"ok": True}
