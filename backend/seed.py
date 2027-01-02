"""Seed defaults on startup and safely backfill missing fields without overwriting admin edits."""
import json
from datetime import datetime, timezone
from pathlib import Path

SEED_FILE = Path(__file__).parent / "seed_data.json"


def load_seed_data() -> dict:
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _is_empty(val) -> bool:
    return val is None or val == "" or val == [] or val == {}


async def seed_defaults(db):
    now = datetime.now(timezone.utc).isoformat()
    data = load_seed_data()

    async def seed_empty_coll(coll, items):
        if await db[coll].count_documents({}) == 0 and items:
            docs = [{**it, "created_at": now} for it in items]
            await db[coll].insert_many(docs)

    # 1. Seed completely empty collections
    await seed_empty_coll("categories", data.get("categories", []))
    await seed_empty_coll("products", data.get("products", []))
    await seed_empty_coll("blog_posts", data.get("blog_posts", []))
    await seed_empty_coll("news_items", data.get("news_items", []))
    await seed_empty_coll("events", data.get("events", []))
    await seed_empty_coll("pages", data.get("pages", []))

    # 2. Safe non-destructive backfill for existing databases
    for cat in data.get("categories", []):
        existing = await db.categories.find_one({"slug": cat["slug"]})
        if not existing:
            await db.categories.insert_one({**cat, "created_at": now})
        elif existing.get("order") is None:
            await db.categories.update_one({"_id": existing["_id"]}, {"$set": {"order": cat.get("order", 99)}})

    for prod in data.get("products", []):
        existing = await db.products.find_one({"slug": prod["slug"]})
        if not existing:
            await db.products.insert_one({**prod, "created_at": now})
            continue
        updates = {}
        for field in (
            "categoryName",
            "hero1",
            "motion",
            "overview",
            "gallery",
            "quickSpecs",
            "keyFeatures",
            "techSpecs",
            "models",
            "applications",
            "howItWorks",
            "compliance",
            "integration",
            "customisation",
            "faq",
            "downloads",
            "datasheetSize",
            "span",
            "seo",
        ):
            if field not in existing or _is_empty(existing.get(field)):
                if not _is_empty(prod.get(field)):
                    updates[field] = prod[field]
        if "featured" not in existing:
            updates["featured"] = prod.get("featured", False)
            updates["featuredOrder"] = prod.get("featuredOrder", 999)
            updates["feature"] = prod.get("feature", False)
        if "order" not in existing:
            updates["order"] = prod.get("order", 999)
        if not existing.get("datasheet") and prod.get("datasheet"):
            updates["datasheet"] = prod["datasheet"]
        if updates:
            await db.products.update_one({"_id": existing["_id"]}, {"$set": updates})

    for post in data.get("blog_posts", []):
        existing = await db.blog_posts.find_one({"slug": post["slug"]})
        if not existing:
            continue  # Do not resurrect posts deleted by admin
        updates = {}
        for field in ("body", "hero", "excerpt", "readTime", "author", "status"):
            if field not in existing or _is_empty(existing.get(field)):
                if not _is_empty(post.get(field)):
                    updates[field] = post[field]
        if updates:
            await db.blog_posts.update_one({"_id": existing["_id"]}, {"$set": updates})

    for page in data.get("pages", []):
        existing = await db.pages.find_one({"slug": page["slug"]})
        if not existing:
            await db.pages.insert_one({**page, "created_at": now})
            continue
        updates = {}
        if _is_empty(existing.get("sections")):
            updates["sections"] = page.get("sections", {})
        if _is_empty(existing.get("seo")):
            updates["seo"] = page.get("seo", {})
        if updates:
            await db.pages.update_one({"_id": existing["_id"]}, {"$set": updates})

    default_settings = data.get("settings", {})
    existing_settings = await db.settings.find_one({"_id": "site"})
    if not existing_settings:
        await db.settings.insert_one({"_id": "site", **default_settings, "created_at": now})
    else:
        updates = {}
        if "company_brochure" not in existing_settings:
            updates["company_brochure"] = default_settings.get("company_brochure", "")
        contact = existing_settings.get("contact")
        if contact is None:
            updates["contact"] = default_settings.get("contact", {})
        elif isinstance(contact, dict) and not contact.get("aboutemail"):
            updates["contact.aboutemail"] = default_settings.get("contact", {}).get("aboutemail", "")
        if updates:
            await db.settings.update_one({"_id": "site"}, {"$set": updates})

    # 3. Seed default RBAC roles idempotently (never overwrite customized manager permissions)
    from permissions import DEFAULT_ROLES, ALL_PERMISSIONS

    for role in DEFAULT_ROLES:
        existing_role = await db.roles.find_one({"key": role["key"]})
        if not existing_role:
            await db.roles.insert_one({**role, "created_at": now, "updated_at": now})
        elif role["key"] == "admin":
            # Ensure admin role always retains full permission catalog
            await db.roles.update_one(
                {"_id": existing_role["_id"]},
                {"$set": {"permissions": list(ALL_PERMISSIONS), "is_system": True}},
            )
