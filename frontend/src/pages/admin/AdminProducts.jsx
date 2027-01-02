import { useAuth } from "@/contexts/AuthContext";
import ResourceManager from "./ResourceManager";

export default function AdminProducts() {
  const { hasPermission } = useAuth();
  return (
    <ResourceManager
      title="Products"
      kicker="(Catalog)"
      endpoint="/products"
      adminEndpoint="/admin/products"
      testidPrefix="products"
      labelKey="name"
      uploadFolder="products"
      canCreate={hasPermission("products.create")}
      canEdit={hasPermission("products.edit")}
      canDelete={hasPermission("products.delete")}
      canUpload={hasPermission("media.upload")}
      fields={[
        { name: "slug", label: "Slug" },
        { name: "category", label: "Category", type: "select", options: ["granulating", "drying", "milling", "blending", "material-handling", "cleaning"] },
        { name: "name", label: "Name", colspan: 2 },
        { name: "tag", label: "Tag / Series" },
        { name: "order", label: "Sort Order", type: "number", defaultValue: 999 },
        { name: "featured", label: "Show on Homepage Grid", type: "checkbox" },
        { name: "featuredOrder", label: "Homepage Order", type: "number", defaultValue: 999 },
        { name: "span", label: "Homepage Card Width", type: "select", options: ["md:col-span-4", "md:col-span-6", "md:col-span-8"], defaultValue: "md:col-span-4" },
        { name: "feature", label: "Large Hero Card on Homepage", type: "checkbox" },
        { name: "hero", label: "Hero image", type: "image", folder: "products" },
        { name: "motion", label: "Process Animation / Video Poster Image", type: "image", folder: "products" },
        { name: "datasheet", label: "Datasheet (PDF)", type: "file", folder: "products", accept: "application/pdf,.pdf", buttonLabel: "Upload Datasheet PDF" },
        { name: "datasheetSize", label: "Datasheet Size Label (optional, e.g. 2.1 MB)" },
        { name: "short", label: "Short description", type: "textarea", rows: 3 },
        { name: "overview", label: "Overview", type: "textarea", rows: 4 },
        { name: "gallery", label: "Gallery images", type: "images", folder: "products" },
        { name: "quickSpecs", label: "Quick Specs", type: "json" },
        { name: "keyFeatures", label: "Key Features", type: "json" },
        { name: "techSpecs", label: "Tech Specs", type: "json" },
        { name: "models", label: "Models (headers, rows)", type: "json" },
        { name: "applications", label: "Applications", type: "json" },
        { name: "howItWorks", label: "How It Works", type: "json" },
        { name: "compliance", label: "Compliance Points", type: "json" },
        { name: "integration", label: "Integration Points", type: "json" },
        { name: "customisation", label: "Customisation Options", type: "json" },
        { name: "faq", label: "FAQs", type: "json" },
        { name: "downloads", label: "Additional Downloads (array of {label,type,size,href})", type: "json" },
        { name: "seo", label: "SEO (title, description, keywords)", type: "json" },
      ]}
    />
  );
}
