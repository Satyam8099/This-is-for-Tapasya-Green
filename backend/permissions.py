"""RBAC permission catalog and default system roles (single source of truth)."""

PERMISSION_GROUPS = [
    {
        "key": "dashboard",
        "label": "Dashboard",
        "description": "Admin overview and enquiry summary statistics.",
        "actions": [
            {"key": "view", "label": "View", "description": "View dashboard overview and stats"},
        ],
    },
    {
        "key": "enquiries",
        "label": "Enquiries",
        "description": "Incoming RFQs, contact, spare parts, and export enquiries.",
        "actions": [
            {"key": "view", "label": "View", "description": "View and inspect enquiries"},
            {"key": "edit", "label": "Update Status", "description": "Change enquiry status and notes"},
            {"key": "delete", "label": "Delete", "description": "Delete enquiries permanently"},
        ],
    },
    {
        "key": "products",
        "label": "Products & Categories",
        "description": "Equipment catalog items and product categories.",
        "actions": [
            {"key": "view", "label": "View", "description": "View products and categories in admin"},
            {"key": "create", "label": "Create", "description": "Add new products and categories"},
            {"key": "edit", "label": "Edit", "description": "Modify existing products and categories"},
            {"key": "delete", "label": "Delete", "description": "Delete products and categories"},
        ],
    },
    {
        "key": "blog",
        "label": "Blog Posts",
        "description": "Articles, draft workflow, publishing, and blog categories.",
        "actions": [
            {"key": "view", "label": "View", "description": "View all blog posts including drafts"},
            {"key": "draft", "label": "Draft Only", "description": "Create and edit posts saved as drafts only"},
            {"key": "publish", "label": "Publish / Edit Live", "description": "Create, edit, and publish live blog posts"},
            {"key": "delete", "label": "Delete", "description": "Delete blog posts and categories"},
        ],
    },
    {
        "key": "news",
        "label": "News & Events",
        "description": "Company news updates and exhibitions/events.",
        "actions": [
            {"key": "view", "label": "View", "description": "View news items and events"},
            {"key": "create", "label": "Create", "description": "Add new news items and events"},
            {"key": "edit", "label": "Edit", "description": "Modify existing news items and events"},
            {"key": "delete", "label": "Delete", "description": "Delete news items and events"},
        ],
    },
    {
        "key": "pages",
        "label": "Pages & SEO",
        "description": "Website page content sections and per-page SEO metadata.",
        "actions": [
            {"key": "view", "label": "View", "description": "View page content and SEO settings"},
            {"key": "create", "label": "Create", "description": "Create new custom pages"},
            {"key": "edit", "label": "Edit", "description": "Edit existing page content and SEO"},
            {"key": "delete", "label": "Delete", "description": "Delete custom pages"},
        ],
    },
    {
        "key": "media",
        "label": "Media Library",
        "description": "Uploaded images, PDFs, and documents stored in GridFS.",
        "actions": [
            {"key": "view", "label": "View", "description": "Browse uploaded files and copy URLs"},
            {"key": "upload", "label": "Upload", "description": "Upload new images and documents"},
            {"key": "delete", "label": "Delete", "description": "Delete uploaded files permanently"},
        ],
    },
    {
        "key": "settings",
        "label": "Site Settings",
        "description": "Contact details, social links, site SEO, and company brochure.",
        "actions": [
            {"key": "view", "label": "View", "description": "View global site settings"},
            {"key": "edit", "label": "Edit", "description": "Modify global site settings"},
        ],
    },
]

ALL_PERMISSIONS = [
    f"{group['key']}.{action['key']}"
    for group in PERMISSION_GROUPS
    for action in group["actions"]
]

ALL_PERMISSIONS_SET = set(ALL_PERMISSIONS)

MANAGER_DEFAULT_PERMISSIONS = [
    "dashboard.view",
    "enquiries.view",
    "products.view",
    "blog.view",
    "blog.draft",
    "news.view",
    "pages.view",
    "media.view",
    "settings.view",
]

DEFAULT_ROLES = [
    {
        "key": "admin",
        "name": "Admin",
        "description": "Full unrestricted access including user and role management.",
        "permissions": list(ALL_PERMISSIONS),
        "is_system": True,
    },
    {
        "key": "manager",
        "name": "Manager",
        "description": "View-only access across the admin panel with permission to create and edit blog drafts.",
        "permissions": list(MANAGER_DEFAULT_PERMISSIONS),
        "is_system": True,
    },
]


def normalize_role_key(raw: str) -> str:
    import re
    cleaned = re.sub(r"[^a-z0-9_-]+", "_", (raw or "").strip().lower()).strip("_-")
    return cleaned


def validate_permissions(perms: list[str] | None) -> list[str]:
    if not perms:
        return []
    seen = set()
    invalid = []
    out = []
    for p in perms:
        key = str(p).strip()
        if key not in ALL_PERMISSIONS_SET:
            invalid.append(key)
        elif key not in seen:
            seen.add(key)
            out.append(key)
    if invalid:
        raise ValueError(f"Unknown permissions: {', '.join(invalid)}")
    return out


def has_permission(user: dict, perm: str) -> bool:
    if user.get("is_admin") or user.get("role") == "admin":
        return True
    return perm in set(user.get("permissions") or [])
