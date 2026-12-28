import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { resolveAssetUrl } from "@/lib/api";
import {
  CATEGORIES as STATIC_CATEGORIES,
  IMAGES,
  PRODUCT_DETAILS as STATIC_PRODUCT_DETAILS,
  PRODUCTS as STATIC_FEATURED_PRODUCTS,
} from "@/lib/site-data";
import { BLOG_POSTS as STATIC_BLOG, NEWS_ITEMS as STATIC_NEWS, EVENTS as STATIC_EVENTS } from "@/data/blog";
import { DEFAULT_PAGES, DEFAULT_SETTINGS } from "@/data/defaultPages";

const SiteDataContext = createContext(null);

export function resolveMedia(keyOrUrl) {
  if (!keyOrUrl || typeof keyOrUrl !== "string") return "";
  if (IMAGES[keyOrUrl]) return IMAGES[keyOrUrl];
  return resolveAssetUrl(keyOrUrl);
}

function normalizeDownloads(prod) {
  const staticFallback = STATIC_PRODUCT_DETAILS[prod.slug]?.downloads || [];
  const rawDownloads = Array.isArray(prod.downloads) && prod.downloads.length > 0 ? prod.downloads : staticFallback;
  const dsUrl = resolveAssetUrl(prod.datasheet || "");

  let foundDatasheet = false;
  const next = rawDownloads.map((d) => {
    const labelLower = (d.label || "").toLowerCase();
    if (labelLower.includes("datasheet") || labelLower === "product datasheet") {
      foundDatasheet = true;
      if (dsUrl) {
        return {
          ...d,
          label: d.label || "Product Datasheet",
          type: d.type || "PDF",
          size: prod.datasheetSize || d.size || "",
          href: dsUrl,
          filename: d.filename || `${prod.slug}-datasheet.pdf`,
        };
      }
      return d.href ? { ...d, href: resolveAssetUrl(d.href) } : d;
    }
    return d.href ? { ...d, href: resolveAssetUrl(d.href) } : d;
  });

  if (dsUrl && !foundDatasheet) {
    next.unshift({
      label: "Product Datasheet",
      type: "PDF",
      size: prod.datasheetSize || "",
      href: dsUrl,
      filename: `${prod.slug}-datasheet.pdf`,
    });
  }
  return next;
}

function normalizeProduct(prod, categoryNameMap) {
  const fallback = STATIC_PRODUCT_DETAILS[prod.slug] || {};
  const catName = prod.categoryName || categoryNameMap[prod.category] || fallback.categoryName || prod.category || "";

  const rawGallery = Array.isArray(prod.gallery)
    ? prod.gallery
    : fallback.gallery || [];

  const models =
    prod.models && Array.isArray(prod.models.headers) && Array.isArray(prod.models.rows) && prod.models.rows.length > 0
      ? prod.models
      : fallback.models || { headers: [], rows: [] };

  return {
    ...fallback,
    ...prod,
    categoryName: catName,
    hero: prod.hero || fallback.hero || "",
    gallery: rawGallery.length > 0 ? rawGallery : fallback.gallery || [],
    quickSpecs: Array.isArray(prod.quickSpecs) && prod.quickSpecs.length > 0 ? prod.quickSpecs : fallback.quickSpecs || [],
    keyFeatures: Array.isArray(prod.keyFeatures) && prod.keyFeatures.length > 0 ? prod.keyFeatures : fallback.keyFeatures || [],
    techSpecs: Array.isArray(prod.techSpecs) && prod.techSpecs.length > 0 ? prod.techSpecs : fallback.techSpecs || [],
    models,
    applications: Array.isArray(prod.applications) && prod.applications.length > 0 ? prod.applications : fallback.applications || [],
    howItWorks: Array.isArray(prod.howItWorks) && prod.howItWorks.length > 0 ? prod.howItWorks : fallback.howItWorks || [],
    compliance: Array.isArray(prod.compliance) && prod.compliance.length > 0 ? prod.compliance : fallback.compliance || [],
    integration: Array.isArray(prod.integration) && prod.integration.length > 0 ? prod.integration : fallback.integration || [],
    customisation: Array.isArray(prod.customisation) && prod.customisation.length > 0 ? prod.customisation : fallback.customisation || [],
    faq: Array.isArray(prod.faq) && prod.faq.length > 0 ? prod.faq : fallback.faq || [],
    downloads: normalizeDownloads(prod),
    related: Array.isArray(prod.related) ? prod.related : fallback.related || [],
  };
}

function buildCategories(apiCategories, productList) {
  const baseCats = Array.isArray(apiCategories) && apiCategories.length > 0 ? apiCategories : STATIC_CATEGORIES;
  return baseCats.map((cat) => {
    const prods = productList.filter((p) => p.category === cat.slug);
    return {
      ...cat,
      products: prods.map((p) => ({ slug: p.slug, name: p.name })),
    };
  });
}

function buildFeaturedProducts(productList, fromApi) {
  if (!fromApi) return STATIC_FEATURED_PRODUCTS;
  const featured = productList
    .filter((p) => p.featured)
    .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999));
  if (featured.length === 0) return STATIC_FEATURED_PRODUCTS;
  return featured.map((p) => ({
    slug: p.slug,
    name: p.name,
    tag: p.categoryName || p.tag || "",
    img: p.hero,
    to: `/product/${p.slug}`,
    span: p.span || "md:col-span-4",
    feature: Boolean(p.feature),
  }));
}

function mergePages(apiPages) {
  const out = {};
  for (const [slug, def] of Object.entries(DEFAULT_PAGES)) {
    out[slug] = {
      ...def,
      seo: { ...(def.seo || {}) },
      sections: { ...(def.sections || {}) },
    };
  }
  if (Array.isArray(apiPages)) {
    for (const p of apiPages) {
      if (!p?.slug) continue;
      const def = out[p.slug] || { slug: p.slug, title: p.title || p.slug, seo: {}, sections: {} };
      const apiSections = p.sections && typeof p.sections === "object" && !Array.isArray(p.sections) ? p.sections : {};
      const apiSeo = p.seo && typeof p.seo === "object" && !Array.isArray(p.seo) ? p.seo : {};
      out[p.slug] = {
        ...def,
        ...p,
        seo: { ...def.seo, ...apiSeo },
        sections: { ...def.sections, ...apiSections },
      };
    }
  }
  return out;
}

function mergeSettings(apiSettings) {
  if (!apiSettings || typeof apiSettings !== "object") return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...apiSettings,
    contact: {
      ...DEFAULT_SETTINGS.contact,
      ...(apiSettings.contact || {}),
    },
    social: {
      ...DEFAULT_SETTINGS.social,
      ...(apiSettings.social || {}),
    },
    seo: {
      ...DEFAULT_SETTINGS.seo,
      ...(apiSettings.seo || {}),
    },
  };
}

export function SiteDataProvider({ children }) {
  const [payload, setPayload] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const refreshSiteData = useCallback(async () => {
    try {
      const r = await api.get("/site-bootstrap");
      setPayload(r.data);
    } catch {
      // Keep static fallback intact if backend is sleeping/unreachable
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  const value = useMemo(() => {
    const fromApi = Boolean(payload);
    const settings = mergeSettings(payload?.settings);
    const pages = mergePages(payload?.pages);

    const rawCats = Array.isArray(payload?.categories) && payload.categories.length > 0 ? payload.categories : STATIC_CATEGORIES;
    const categoryNameMap = Object.fromEntries(rawCats.map((c) => [c.slug, c.name]));

    const rawProducts =
      fromApi && Array.isArray(payload.products)
        ? payload.products
        : Object.values(STATIC_PRODUCT_DETAILS);

    const products = rawProducts.map((p) => normalizeProduct(p, categoryNameMap));

    // Attach dynamic related products if none explicitly set
    const productMap = {};
    for (const p of products) {
      productMap[p.slug] = p;
    }
    for (const p of products) {
      if (!p.related || p.related.length === 0) {
        p.related = products
          .filter((other) => other.category === p.category && other.slug !== p.slug)
          .slice(0, 3)
          .map((other) => ({ slug: other.slug, name: other.name }));
      }
    }

    const categories = buildCategories(rawCats, products);
    const featuredProducts = buildFeaturedProducts(products, fromApi);

    const blogPosts =
      fromApi && Array.isArray(payload.blog)
        ? payload.blog.filter((b) => b.status !== "draft")
        : STATIC_BLOG;
    const newsItems = fromApi && Array.isArray(payload.news) ? payload.news : STATIC_NEWS;
    const events = fromApi && Array.isArray(payload.events) ? payload.events : STATIC_EVENTS;

    const getPage = (slug) => pages[slug] || { slug, title: slug, seo: {}, sections: {} };

    return {
      loaded,
      fromApi,
      settings,
      contact: settings.contact || DEFAULT_SETTINGS.contact,
      pages,
      getPage,
      categories,
      products,
      productMap,
      featuredProducts,
      blogPosts,
      newsItems,
      events,
      resolveImg: resolveMedia,
      resolveAssetUrl,
      refreshSiteData,
    };
  }, [payload, loaded, refreshSiteData]);

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error("useSiteData must be used inside SiteDataProvider");
  }
  return ctx;
}

function upsertMeta(selector, attrName, attrVal, content) {
  if (!content) return;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function usePageSeo(slugOrSeo, fallbackTitle, fallbackDescription) {
  const { pages, settings } = useSiteData();
  const seoObj =
    typeof slugOrSeo === "string"
      ? pages[slugOrSeo]?.seo || {}
      : slugOrSeo && typeof slugOrSeo === "object"
        ? slugOrSeo
        : {};

  const title = seoObj.title || fallbackTitle || settings.seo?.site_title || "";
  const description = seoObj.description || fallbackDescription || settings.seo?.site_description || "";
  const keywords = seoObj.keywords || "";
  const ogImage = resolveMedia(seoObj.og_image || settings.seo?.og_image || "");

  useEffect(() => {
    if (title) document.title = title;
    upsertMeta('meta[name="description"]', "name", "description", description);
    upsertMeta('meta[name="keywords"]', "name", "keywords", keywords);
    upsertMeta('meta[property="og:title"]', "property", "og:title", title);
    upsertMeta('meta[property="og:description"]', "property", "og:description", description);
    upsertMeta('meta[property="og:image"]', "property", "og:image", ogImage);
  }, [title, description, keywords, ogImage]);
}
