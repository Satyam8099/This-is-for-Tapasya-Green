import { useAuth } from "@/contexts/AuthContext";
import ResourceManager from "./ResourceManager";

export default function AdminBlog() {
  const { hasPermission } = useAuth();
  const canPublish = hasPermission("blog.publish");
  const canDraft = hasPermission("blog.draft");
  const draftOnly = canDraft && !canPublish;

  return (
    <ResourceManager
      title="Blog Posts"
      kicker="(Blog)"
      endpoint="/admin/blog"
      adminEndpoint="/admin/blog"
      testidPrefix="blog"
      labelKey="title"
      uploadFolder="blog"
      canCreate={canPublish || canDraft}
      canEdit={canPublish || canDraft}
      canDelete={hasPermission("blog.delete")}
      canUpload={hasPermission("media.upload")}
      draftOnly={draftOnly}
      showStatusBadge
      fields={[
        { name: "slug", label: "Slug", placeholder: "unique-url-slug", colspan: 1 },
        { name: "category", label: "Category", type: "select", options: ["Engineering", "Operations", "Regulatory", "Product", "News"] },
        { name: "title", label: "Title", colspan: 2 },
        { name: "excerpt", label: "Excerpt", type: "textarea", rows: 3 },
        { name: "author", label: "Author" },
        { name: "date", label: "Date", type: "date" },
        { name: "readTime", label: "Read Time", placeholder: "e.g. 6 min read" },
        { name: "status", label: "Status", type: "select", options: ["draft", "published"], defaultValue: draftOnly ? "draft" : "published" },
        { name: "hero", label: "Hero Image (upload or key)", type: "image", folder: "blog" },
        { name: "attachment", label: "Attachment (optional PDF)", type: "file", folder: "blog", accept: "application/pdf,.pdf", buttonLabel: "Upload PDF" },
        { name: "body", label: "Body (array of {type:'p'|'h'|'list'|'img', ...})", type: "json", rows: 10 },
        { name: "seo", label: "SEO (title, description, keywords)", type: "json", rows: 4 },
      ]}
    />
  );
}
