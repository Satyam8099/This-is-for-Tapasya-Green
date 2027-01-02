import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useSiteData } from "@/contexts/SiteDataContext";
import { useAuth } from "@/contexts/AuthContext";
import { DEFAULT_PAGES } from "@/data/defaultPages";
import { ImageField, FileField } from "./ResourceManager";
import { Save, Plus, Trash2, ExternalLink, ChevronDown, ChevronRight } from "lucide-react";

const PAGE_SLUGS = ["home", "about", "capabilities", "global", "spares", "contact", "blog", "news"];
const ROUTE_MAP = {
  home: "/",
  about: "/about",
  capabilities: "/capabilities",
  global: "/global",
  spares: "/spares",
  contact: "/contact",
  blog: "/blog",
  news: "/news",
};

const humanize = (key = "") =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());

const isImageKey = (key = "") => /(^|_|-)(img|image|bgImage|serviceImage|og_image|banner|photo)$/i.test(key) || /Image$/i.test(key);
const isFileKey = (key = "") => /(pdf|brochure|datasheet|attachment|file)$/i.test(key);
const isLongText = (key = "", val = "") =>
  /(body|intro|desc|description|note|tagline|address|scope|heading|title)$/i.test(key) ||
  (typeof val === "string" && (val.includes("\n") || val.length > 75));

const inputCls = "w-full bg-white border border-black/15 px-3 py-2 font-mono text-sm focus:outline-none focus:border-tapasya-blue";
const labelCls = "font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1";

function cloneEmpty(template) {
  if (Array.isArray(template)) return [];
  if (template && typeof template === "object") {
    return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, cloneEmpty(v)]));
  }
  if (typeof template === "number") return 0;
  return "";
}

/* Recursive visual editor for arbitrary section data */
function SchemaField({ fieldKey, label, value, onChange, depth = 0, testid = "", disabled = false, allowUpload = true }) {
  const [open, setOpen] = useState(depth < 1);

  if (isImageKey(fieldKey) && (typeof value === "string" || value == null)) {
    return (
      <ImageField
        label={label}
        value={value || ""}
        folder="pages"
        disabled={disabled}
        allowUpload={allowUpload}
        testid={testid || `page-img-${fieldKey}`}
        onChange={onChange}
      />
    );
  }

  if (isFileKey(fieldKey) && (typeof value === "string" || value == null)) {
    return (
      <FileField
        label={label}
        value={value || ""}
        folder="pages"
        accept="application/pdf,.pdf,.doc,.docx"
        buttonLabel="Upload PDF"
        disabled={disabled}
        allowUpload={allowUpload}
        testid={testid || `page-file-${fieldKey}`}
        onChange={onChange}
      />
    );
  }

  if (Array.isArray(value)) {
    const isPrimitiveArray = value.every((item) => typeof item !== "object" || item === null);
    const addItem = () => {
      if (value.length === 0) onChange([...value, ""]);
      else if (typeof value[0] === "object" && value[0] !== null) onChange([...value, cloneEmpty(value[0])]);
      else if (typeof value[0] === "number") onChange([...value, 0]);
      else onChange([...value, ""]);
    };

    return (
      <div className="border border-black/10 bg-slate-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 font-mono uppercase text-[0.65rem] tracking-[0.2em] text-ink/70 hover:text-ink"
          >
            {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            {label} ({value.length})
          </button>
          {!disabled && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                addItem();
              }}
              className="inline-flex items-center gap-1 text-tapasya-blue font-mono uppercase text-[0.6rem] tracking-widest hover:underline"
            >
              <Plus size={12} /> Add item
            </button>
          )}
        </div>

        {open && (
          <div className="space-y-3">
            {value.length === 0 && <p className="font-mono text-xs text-ink/40">No items yet.</p>}
            {value.map((item, idx) => (
              <div key={idx} className="bg-white border border-black/10 p-3 flex items-start gap-3">
                <span className="font-mono text-[0.6rem] text-ink/40 pt-2 w-6 shrink-0">{String(idx + 1).padStart(2, "0")}</span>
                <div className="flex-1 min-w-0 space-y-3">
                  {isPrimitiveArray ? (
                    <input
                      disabled={disabled}
                      className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
                      value={item ?? ""}
                      onChange={(e) => {
                        const next = [...value];
                        next[idx] = typeof item === "number" ? Number(e.target.value) : e.target.value;
                        onChange(next);
                      }}
                    />
                  ) : (
                    Object.entries(item || {}).map(([k, v]) => (
                      <SchemaField
                        key={k}
                        fieldKey={k}
                        label={humanize(k)}
                        value={v}
                        depth={depth + 1}
                        disabled={disabled}
                        allowUpload={allowUpload}
                        testid={`${testid}-${idx}-${k}`}
                        onChange={(newVal) => {
                          const next = [...value];
                          next[idx] = { ...item, [k]: newVal };
                          onChange(next);
                        }}
                      />
                    ))
                  )}
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((_, j) => j !== idx))}
                    className="text-ink/40 hover:text-red-600 p-1 shrink-0"
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (value && typeof value === "object") {
    return (
      <div className="border border-black/10 bg-white p-4 space-y-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center justify-between font-display uppercase tracking-tight text-lg text-ink"
        >
          <span>{label}</span>
          {open ? <ChevronDown size={16} className="text-ink/40" /> : <ChevronRight size={16} className="text-ink/40" />}
        </button>
        {open && (
          <div className="space-y-4 pt-2 border-t border-black/5">
            {Object.entries(value).map(([k, v]) => (
              <SchemaField
                key={k}
                fieldKey={k}
                label={humanize(k)}
                value={v}
                depth={depth + 1}
                disabled={disabled}
                allowUpload={allowUpload}
                testid={`${testid}-${k}`}
                onChange={(newVal) => onChange({ ...value, [k]: newVal })}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (typeof value === "number") {
    return (
      <div>
        <span className={labelCls}>{label}</span>
        <input
          disabled={disabled}
          type="number"
          className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
          value={value}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        />
      </div>
    );
  }

  if (typeof value === "boolean") {
    return (
      <label className={`flex items-center gap-2 ${disabled ? "cursor-default opacity-70" : "cursor-pointer"}`}>
        <input disabled={disabled} type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-slate-800" />
        <span className="font-mono uppercase text-[0.65rem] tracking-[0.2em] text-ink/70">{label}</span>
      </label>
    );
  }

  if (isLongText(fieldKey, value)) {
    return (
      <div>
        <span className={labelCls}>{label}</span>
        <textarea
          disabled={disabled}
          rows={Math.min(6, Math.max(2, String(value || "").split("\n").length + 1))}
          className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  return (
    <div>
      <span className={labelCls}>{label}</span>
      <input
        disabled={disabled}
        className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default function AdminPages() {
  const { refreshSiteData } = useSiteData();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("pages.create");
  const canEdit = hasPermission("pages.edit");
  const canDelete = hasPermission("pages.delete");
  const canUpload = hasPermission("media.upload");
  const isViewOnly = !canCreate && !canEdit;

  const [pages, setPages] = useState([]);
  const [current, setCurrent] = useState(null);
  const [mode, setMode] = useState("visual"); // visual | json
  const [rawJson, setRawJson] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", error: false });

  const hydratePage = (p) => {
    const def = DEFAULT_PAGES[p.slug] || { slug: p.slug, title: p.title || p.slug, seo: {}, sections: {} };
    const existingSections = p.sections && typeof p.sections === "object" && !Array.isArray(p.sections) ? p.sections : {};
    const mergedSections = { ...(def.sections || {}), ...existingSections };
    const mergedSeo = { ...(def.seo || {}), ...(p.seo || {}) };
    return {
      ...def,
      ...p,
      seo: mergedSeo,
      sections: mergedSections,
    };
  };

  const load = async () => {
    const r = await api.get("/admin/pages");
    const dbPages = Array.isArray(r.data) ? r.data : [];
    const bySlug = Object.fromEntries(dbPages.map((p) => [p.slug, p]));
    const combined = [
      ...PAGE_SLUGS.map((slug) => hydratePage(bySlug[slug] || { slug })),
      ...dbPages.filter((p) => !PAGE_SLUGS.includes(p.slug)).map(hydratePage),
    ];
    setPages(combined);
    return combined;
  };

  useEffect(() => {
    load().then((list) => {
      if (list.length > 0 && !current) {
        selectPage(list[0]);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectPage = (p) => {
    setCurrent(p);
    setRawJson(JSON.stringify(p.sections || {}, null, 2));
    setJsonError("");
    setMsg({ text: "", error: false });
  };

  const updateSections = (nextSections) => {
    setCurrent((prev) => ({ ...prev, sections: nextSections }));
    setRawJson(JSON.stringify(nextSections, null, 2));
    setJsonError("");
  };

  const canSaveCurrent = current?.id ? canEdit : canCreate;

  const save = async () => {
    if (!current?.slug || !canSaveCurrent) return;
    if (mode === "json" && jsonError) {
      setMsg({ text: "Fix invalid JSON before saving", error: true });
      return;
    }
    setBusy(true);
    try {
      const payload = {
        slug: current.slug,
        title: current.title || humanize(current.slug),
        seo: current.seo || {},
        sections: current.sections || {},
      };
      await api.put("/admin/pages", payload);
      setMsg({ text: "Saved", error: false });
      const list = await load();
      const updated = list.find((p) => p.slug === current.slug);
      if (updated) selectPage(updated);
      refreshSiteData();
      setTimeout(() => setMsg({ text: "", error: false }), 2000);
    } catch (e) {
      setMsg({ text: e.response?.data?.detail || "Save failed", error: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p) => {
    if (!p.id || !canDelete) return;
    if (!window.confirm(`Delete page "${p.title || p.slug}"? Built-in pages will revert to defaults.`)) return;
    await api.delete(`/admin/pages/${p.id}`);
    const list = await load();
    if (current?.id === p.id) {
      if (list.length > 0) selectPage(list[0]);
      else setCurrent(null);
    }
    refreshSiteData();
  };

  return (
    <div className="p-8 md:p-12" data-testid="admin-pages">
      <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">(Pages & SEO)</p>
      <div className="mt-4 flex items-end justify-between flex-wrap gap-4">
        <h1 className="font-display font-bold uppercase tracking-tighter leading-none text-4xl md:text-5xl text-ink">
          Page Content
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          {isViewOnly && (
            <span className="font-mono uppercase text-[0.6rem] tracking-widest bg-slate-100 border border-black/10 text-ink/70 px-3 py-1.5">
              View-Only Access
            </span>
          )}
          {current && ROUTE_MAP[current.slug] && (
            <a
              href={ROUTE_MAP[current.slug]}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-black/15 px-4 py-2 font-mono uppercase text-[0.65rem] tracking-widest text-ink/70 hover:border-tapasya-blue hover:text-tapasya-blue"
            >
              View Live Page <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-black/10 h-fit">
          <div className="p-4 border-b border-black/10 flex items-center justify-between">
            <span className="font-mono uppercase text-[0.65rem] tracking-widest text-ink/50">Pages ({pages.length})</span>
            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  const slug = window.prompt("Enter new page slug (lowercase, e.g. careers):");
                  if (!slug) return;
                  const clean = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
                  if (!clean) return;
                  selectPage({ slug: clean, title: humanize(clean), seo: { title: "", description: "", keywords: "", og_image: "" }, sections: { hero: { kicker: humanize(clean), title: "", intro: "" } } });
                }}
                className="inline-flex items-center gap-1 text-tapasya-blue font-mono uppercase text-[0.6rem] tracking-widest"
              >
                <Plus size={12} /> New
              </button>
            )}
          </div>
          <ul>
            {pages.map((p) => (
              <li key={p.slug} className={`border-b border-black/5 ${current?.slug === p.slug ? "bg-slate-800/5" : ""}`}>
                <button onClick={() => selectPage(p)} className="w-full text-left px-4 py-3">
                  <p className="font-display uppercase tracking-tight text-sm text-ink truncate">{p.title || humanize(p.slug)}</p>
                  <p className="font-mono text-[0.6rem] tracking-widest text-ink/40 mt-1">/{p.slug === "home" ? "" : p.slug}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-6">
          {!current ? (
            <div className="bg-white border border-black/10 p-6 text-ink/50">Select a page to view.</div>
          ) : (
            <>
              {/* Top Meta & SEO */}
              <div className="bg-white border border-black/10 p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className={labelCls}>Page Slug</span>
                    <input className={`${inputCls} bg-slate-50`} value={current.slug} readOnly />
                  </div>
                  <div>
                    <span className={labelCls}>Admin Title</span>
                    <input
                      disabled={!canSaveCurrent}
                      className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
                      value={current.title || ""}
                      onChange={(e) => setCurrent({ ...current, title: e.target.value })}
                    />
                  </div>
                </div>
                <div className="pt-4 border-t border-black/10">
                  <p className="font-mono uppercase text-[0.65rem] tracking-[0.25em] text-tapasya-blue mb-3">SEO Settings</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className={labelCls}>Meta Title</span>
                      <input
                        disabled={!canSaveCurrent}
                        className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
                        value={current.seo?.title || ""}
                        onChange={(e) => setCurrent({ ...current, seo: { ...current.seo, title: e.target.value } })}
                      />
                    </div>
                    <div>
                      <span className={labelCls}>Keywords</span>
                      <input
                        disabled={!canSaveCurrent}
                        className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
                        value={current.seo?.keywords || ""}
                        onChange={(e) => setCurrent({ ...current, seo: { ...current.seo, keywords: e.target.value } })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <span className={labelCls}>Meta Description</span>
                      <textarea
                        disabled={!canSaveCurrent}
                        rows={2}
                        className={`${inputCls} disabled:bg-slate-50 disabled:text-ink/60`}
                        value={current.seo?.description || ""}
                        onChange={(e) => setCurrent({ ...current, seo: { ...current.seo, description: e.target.value } })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <ImageField
                        label="OG Share Image"
                        value={current.seo?.og_image || ""}
                        folder="pages"
                        disabled={!canSaveCurrent}
                        allowUpload={canUpload}
                        testid={`pages-${current.slug}-og`}
                        onChange={(v) => setCurrent({ ...current, seo: { ...current.seo, og_image: v } })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Mode toggle */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex gap-2">
                  {[
                    { k: "visual", l: "Visual Form Editor" },
                    { k: "json", l: "Advanced JSON" },
                  ].map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() => setMode(t.k)}
                      className={`px-4 py-2 font-mono uppercase text-[0.65rem] tracking-[0.2em] border ${
                        mode === t.k ? "border-tapasya-blue bg-slate-800 text-white" : "border-black/15 text-ink/70 hover:border-ink"
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
                {(canSaveCurrent || (current.id && !PAGE_SLUGS.includes(current.slug) && canDelete) || msg.text) && (
                  <div className="flex items-center gap-3">
                    {canSaveCurrent && (
                      <button
                        disabled={busy}
                        onClick={save}
                        data-testid="pages-save"
                        className="inline-flex items-center gap-2 bg-slate-800 text-white pl-5 pr-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900 disabled:opacity-50"
                      >
                        <Save size={14} /> {busy ? "Saving…" : "Save Page"}
                      </button>
                    )}
                    {current.id && !PAGE_SLUGS.includes(current.slug) && canDelete && (
                      <button
                        type="button"
                        onClick={() => remove(current)}
                        className="inline-flex items-center gap-2 border border-black/15 px-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest text-ink/70 hover:bg-red-600 hover:text-white hover:border-red-600"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                    {msg.text && (
                      <span className={`font-mono uppercase text-[0.6rem] tracking-widest ${msg.error ? "text-red-600" : "text-green-600"}`}>
                        {msg.text}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {mode === "visual" ? (
                <div className="space-y-4">
                  {Object.entries(current.sections || {}).map(([secKey, secVal]) => (
                    <SchemaField
                      key={secKey}
                      fieldKey={secKey}
                      label={humanize(secKey)}
                      value={secVal}
                      depth={0}
                      disabled={!canSaveCurrent}
                      allowUpload={canUpload}
                      testid={`pages-${current.slug}-${secKey}`}
                      onChange={(newVal) => updateSections({ ...current.sections, [secKey]: newVal })}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-black/10 p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className={labelCls}>Sections JSON</span>
                    {jsonError && <span className="font-mono text-xs text-red-600">{jsonError}</span>}
                  </div>
                  <textarea
                    disabled={!canSaveCurrent}
                    rows={22}
                    className={`${inputCls} font-mono disabled:bg-slate-50 disabled:text-ink/60 ${jsonError ? "border-red-500 focus:border-red-500" : ""}`}
                    value={rawJson}
                    onChange={(e) => {
                      const v = e.target.value;
                      setRawJson(v);
                      try {
                        const parsed = JSON.parse(v);
                        setJsonError("");
                        setCurrent((prev) => ({ ...prev, sections: parsed }));
                      } catch {
                        setJsonError("Invalid JSON syntax");
                      }
                    }}
                  />
                </div>
              )}

              {canSaveCurrent && (
                <div className="flex items-center gap-3 pb-8">
                  <button
                    disabled={busy}
                    onClick={save}
                    className="inline-flex items-center gap-2 bg-slate-800 text-white pl-5 pr-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900 disabled:opacity-50"
                  >
                    <Save size={14} /> {busy ? "Saving…" : "Save Page"}
                  </button>
                  {msg.text && (
                    <span className={`font-mono uppercase text-[0.6rem] tracking-widest ${msg.error ? "text-red-600" : "text-green-600"}`}>
                      {msg.text}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
