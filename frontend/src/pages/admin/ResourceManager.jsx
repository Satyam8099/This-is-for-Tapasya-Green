import { useEffect, useRef, useState } from "react";
import api, { resolveAssetUrl } from "@/lib/api";
import { IMAGES } from "@/lib/site-data";
import { useSiteData } from "@/contexts/SiteDataContext";
import { Save, Plus, Trash2, Upload, X, FileText, ExternalLink } from "lucide-react";

export const uploadFile = async (file, folder = "general") => {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const r = await api.post("/admin/uploads", fd);
  return r.data.url;
};

const previewSrc = (value) => {
  if (!value || typeof value !== "string") return "";
  if (IMAGES[value]) return IMAGES[value];
  return resolveAssetUrl(value);
};

/* Single image field: preview + upload + manual value/key */
export function ImageField({ label, value = "", onChange, testid = "image", folder = "general", disabled = false, allowUpload = true }) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const src = previewSrc(value);
  const canPreview =
    typeof src === "string" &&
    (src.startsWith("http") || src.startsWith("/products/") || src.startsWith("/api/files/") || src === "/logo.png");

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      onChange(await uploadFile(f, folder));
    } catch (err) {
      alert(err.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {label && <span className="font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1">{label}</span>}
      <div className="flex items-start gap-3">
        {canPreview && (
          <img
            src={src}
            alt=""
            data-testid={`${testid}-preview`}
            className="w-20 h-20 object-cover border border-black/10 bg-slate-50 shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <input
            disabled={disabled}
            className="w-full bg-white border border-black/15 px-3 py-2 font-mono text-sm focus:outline-none focus:border-tapasya-blue disabled:bg-slate-50 disabled:text-ink/60"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Upload photo or paste URL / key"
            data-testid={`${testid}-input`}
          />
          {!disabled && (
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              {allowUpload && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                  data-testid={`${testid}-upload`}
                  className="inline-flex items-center gap-1.5 border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                >
                  <Upload size={12} /> {busy ? "Uploading…" : "Upload photo"}
                </button>
              )}
              {value && (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="inline-flex items-center gap-1 border border-black/15 px-2 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/60 hover:bg-slate-800 hover:text-white"
                >
                  <X size={12} /> Clear
                </button>
              )}
            </div>
          )}
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick} />
        </div>
      </div>
    </div>
  );
}

/* Single file field (PDF datasheets / brochures / DOCX): link + upload + clear */
export function FileField({
  label,
  value = "",
  onChange,
  testid = "file",
  folder = "documents",
  accept = "application/pdf,.pdf,.doc,.docx,.xls,.xlsx",
  buttonLabel = "Upload PDF / File",
  disabled = false,
  allowUpload = true,
}) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const hasFile = typeof value === "string" && value.trim().length > 0;
  const resolvedHref = resolveAssetUrl(value);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      onChange(await uploadFile(f, folder));
    } catch (err) {
      alert(err.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {label && <span className="font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1">{label}</span>}
      <div className="space-y-2">
        <input
          disabled={disabled}
          className="w-full bg-white border border-black/15 px-3 py-2 font-mono text-sm focus:outline-none focus:border-tapasya-blue disabled:bg-slate-50 disabled:text-ink/60"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="No file attached — upload or paste URL"
          data-testid={`${testid}-input`}
        />
        <div className="flex items-center gap-2 flex-wrap">
          {hasFile && (
            <>
              <a
                href={resolvedHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`${testid}-link`}
                className="inline-flex items-center gap-1.5 border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-tapasya-blue hover:border-tapasya-blue truncate max-w-[260px]"
              >
                <FileText size={12} /> {value.split("/").pop()} <ExternalLink size={10} />
              </a>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  data-testid={`${testid}-clear`}
                  className="inline-flex items-center gap-1 border border-black/15 px-2 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/60 hover:bg-slate-800 hover:text-white"
                >
                  <X size={12} /> Clear
                </button>
              )}
            </>
          )}
          {!disabled && allowUpload && (
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              data-testid={`${testid}-upload`}
              className="inline-flex items-center gap-1.5 border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              <Upload size={12} /> {busy ? "Uploading…" : hasFile ? "Replace file" : buttonLabel}
            </button>
          )}
          <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={pick} />
        </div>
      </div>
    </div>
  );
}

/* Multi image field: thumb grid + multi upload + remove */
export function ImagesField({ label, value, onChange, testid = "images", folder = "general", disabled = false, allowUpload = true }) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  let arr = [];
  if (Array.isArray(value)) arr = value;
  else if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      arr = Array.isArray(parsed) ? parsed : [];
    } catch {
      arr = [];
    }
  }

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadFile(f, folder));
      onChange([...arr, ...urls]);
    } catch (err) {
      alert(err.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="md:col-span-2">
      {label && <span className="font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1">{label}</span>}
      <div className="flex flex-wrap gap-3">
        {arr.map((u, i) => (
          <div key={`${u}-${i}`} className="relative group">
            <img
              src={previewSrc(u)}
              alt=""
              data-testid={`${testid}-thumb-${i}`}
              className="w-20 h-20 object-cover border border-black/10 bg-slate-50"
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => onChange(arr.filter((_, j) => j !== i))}
                data-testid={`${testid}-remove-${i}`}
                className="absolute -top-2 -right-2 bg-slate-800 text-white rounded-full p-0.5 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
              >
                <X size={12} />
              </button>
            )}
          </div>
        ))}
        {!disabled && allowUpload && (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            data-testid={`${testid}-upload`}
            className="w-20 h-20 border border-dashed border-black/25 inline-flex flex-col items-center justify-center gap-1 text-ink/50 hover:border-tapasya-blue hover:text-tapasya-blue disabled:opacity-50"
          >
            <Upload size={14} />
            <span className="font-mono uppercase text-[0.5rem] tracking-widest">{busy ? "…" : "Add"}</span>
          </button>
        )}
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
      </div>
    </div>
  );
}

/* Reusable simple resource manager (list on left, editor on right) */
export default function ResourceManager({
  title,
  kicker = "(Manage)",
  endpoint,
  adminEndpoint,
  fields,
  labelKey = "title",
  slugField = "slug",
  testidPrefix,
  uploadFolder = "general",
  stripId = true,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  canUpload = true,
  draftOnly = false,
  showStatusBadge = false,
}) {
  const { refreshSiteData } = useSiteData();
  const [items, setItems] = useState([]);
  const [current, setCurrent] = useState(null);
  const [rawJson, setRawJson] = useState({});
  const [jsonErrors, setJsonErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", error: false });

  const load = () => api.get(endpoint).then((r) => setItems(r.data));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const selectItem = (item) => {
    setCurrent(item);
    setMsg({ text: "", error: false });
    const nextRaw = {};
    for (const f of fields) {
      if (f.type === "json") {
        const v = item?.[f.name];
        nextRaw[f.name] = v === undefined || v === null || v === "" ? "" : typeof v === "string" ? v : JSON.stringify(v, null, 2);
      }
    }
    setRawJson(nextRaw);
    setJsonErrors({});
  };

  const emptyItem = () =>
    Object.fromEntries(
      fields.map((f) => [
        f.name,
        draftOnly && f.name === "status"
          ? "draft"
          : f.type === "list" || f.type === "images"
            ? []
            : f.type === "checkbox"
              ? Boolean(f.defaultValue)
              : f.type === "number"
                ? f.defaultValue ?? 0
                : f.defaultValue ?? "",
      ]),
    );

  const isExisting = Boolean(current?.id);
  const isPublishedLocked = draftOnly && isExisting && (current?.status || "published") !== "draft";
  const canSaveCurrent = !isPublishedLocked && (isExisting ? canEdit : canCreate);
  const isViewOnly = !canCreate && !canEdit;

  const save = async () => {
    if (!canSaveCurrent) return;
    const errKeys = Object.keys(jsonErrors).filter((k) => jsonErrors[k]);
    if (errKeys.length > 0) {
      setMsg({ text: `Fix invalid JSON in: ${errKeys.join(", ")}`, error: true });
      return;
    }

    setBusy(true);
    try {
      const payload = { ...current };
      if (draftOnly) payload.status = "draft";
      if (stripId) {
        delete payload.id;
        delete payload._id;
      }
      const res = await api.put(adminEndpoint, payload);
      if (res?.data?.id) {
        setCurrent((prev) =>
          prev
            ? {
                ...prev,
                id: res.data.id,
                ...(res.data.status ? { status: res.data.status } : {}),
              }
            : prev,
        );
      }
      setMsg({ text: draftOnly ? "Draft saved" : "Saved", error: false });
      await load();
      refreshSiteData();
      setTimeout(() => setMsg({ text: "", error: false }), 2000);
    } catch (e) {
      setMsg({ text: e.response?.data?.detail || "Save failed", error: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (it) => {
    if (!canDelete) return;
    if (!window.confirm("Delete this item?")) return;
    try {
      await api.delete(`${adminEndpoint}/${it.id}`);
      if (current?.id === it.id) setCurrent(null);
      await load();
      refreshSiteData();
    } catch (e) {
      setMsg({ text: e.response?.data?.detail || "Delete failed", error: true });
    }
  };

  const inputCls = "w-full bg-white border border-black/15 px-3 py-2 font-mono text-sm focus:outline-none focus:border-tapasya-blue disabled:bg-slate-50 disabled:text-ink/60";
  const labelCls = "font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1";

  return (
    <div className="p-8 md:p-12" data-testid={`admin-${testidPrefix}`}>
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">{kicker}</p>
          <h1 className="mt-4 font-display font-bold uppercase tracking-tighter leading-none text-4xl md:text-5xl text-ink">{title}</h1>
        </div>
        {isViewOnly && (
          <span className="font-mono uppercase text-[0.6rem] tracking-widest bg-slate-100 border border-black/10 text-ink/70 px-3 py-1.5">
            View-Only Access
          </span>
        )}
        {draftOnly && (
          <span className="font-mono uppercase text-[0.6rem] tracking-widest bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5">
            Draft-Only Mode
          </span>
        )}
      </div>

      {draftOnly && (
        <div className="mt-6 bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 font-mono">
          Your role can create and edit blog posts as <b>drafts only</b>. Published articles are view-only and cannot be modified or published.
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-black/10">
          <div className="p-4 border-b border-black/10 flex items-center justify-between">
            <span className="font-mono uppercase text-[0.65rem] tracking-widest text-ink/50">Items ({items.length})</span>
            {canCreate && (
              <button data-testid={`${testidPrefix}-new`} onClick={() => selectItem(emptyItem())} className="inline-flex items-center gap-1 text-tapasya-blue font-mono uppercase text-[0.6rem] tracking-widest">
                <Plus size={12} /> {draftOnly ? "New Draft" : "New"}
              </button>
            )}
          </div>
          <ul className="max-h-[70vh] overflow-y-auto">
            {items.map((it) => {
              const status = it.status || "published";
              return (
                <li key={it.id} className={`border-b border-black/5 ${current?.id === it.id ? "bg-slate-800/5" : ""}`}>
                  <button onClick={() => selectItem(it)} className="w-full text-left px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display uppercase tracking-tight text-sm text-ink truncate">{it[labelKey] || it.slug || "(untitled)"}</p>
                      {showStatusBadge && (
                        <span
                          className={`shrink-0 font-mono uppercase text-[0.55rem] tracking-widest px-1.5 py-0.5 ${
                            status === "draft" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-700"
                          }`}
                        >
                          {status}
                        </span>
                      )}
                    </div>
                    {it[slugField] && <p className="font-mono text-[0.6rem] tracking-widest text-ink/40 mt-1">{it[slugField]}</p>}
                  </button>
                </li>
              );
            })}
            {items.length === 0 && <li className="p-4 text-sm text-ink/50">No items yet.</li>}
          </ul>
        </div>

        <div className="lg:col-span-2">
          {!current ? (
            <div className="bg-white border border-black/10 p-6 text-ink/50">
              {canCreate ? (
                <>Select an item to {canEdit ? "edit" : "view"} or click <b>{draftOnly ? "New Draft" : "New"}</b>.</>
              ) : (
                <>Select an item to inspect its details.</>
              )}
            </div>
          ) : (
            <div className="bg-white border border-black/10 p-6">
              {isPublishedLocked && (
                <div className="mb-5 bg-slate-50 border border-slate-200 px-4 py-2.5 text-xs font-mono text-ink/70">
                  This post is <b>published</b>. Your role has draft-only access, so this article is read-only.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fields.map((f) => {
                  const val = current[f.name] ?? "";
                  const cs = f.colspan === 2 ? "md:col-span-2" : "";
                  const fieldDisabled = !canSaveCurrent || (draftOnly && f.name === "status");
                  if (f.type === "image") {
                    return (
                      <div key={f.name} className={cs || "md:col-span-2"}>
                        <ImageField
                          label={f.label}
                          value={val}
                          folder={f.folder || uploadFolder}
                          disabled={!canSaveCurrent}
                          allowUpload={canUpload}
                          onChange={(v) => setCurrent({ ...current, [f.name]: v })}
                          testid={`${testidPrefix}-${f.name}`}
                        />
                      </div>
                    );
                  }
                  if (f.type === "file") {
                    return (
                      <div key={f.name} className={cs || "md:col-span-2"}>
                        <FileField
                          label={f.label}
                          value={val}
                          folder={f.folder || uploadFolder}
                          accept={f.accept}
                          buttonLabel={f.buttonLabel}
                          disabled={!canSaveCurrent}
                          allowUpload={canUpload}
                          onChange={(v) => setCurrent({ ...current, [f.name]: v })}
                          testid={`${testidPrefix}-${f.name}`}
                        />
                      </div>
                    );
                  }
                  if (f.type === "images") {
                    return (
                      <ImagesField
                        key={f.name}
                        label={f.label}
                        value={val}
                        folder={f.folder || uploadFolder}
                        disabled={!canSaveCurrent}
                        allowUpload={canUpload}
                        onChange={(v) => setCurrent({ ...current, [f.name]: v })}
                        testid={`${testidPrefix}-${f.name}`}
                      />
                    );
                  }
                  if (f.type === "checkbox") {
                    return (
                      <label key={f.name} className={`flex items-center gap-2.5 pt-4 ${fieldDisabled ? "cursor-default opacity-70" : "cursor-pointer"} ${cs}`}>
                        <input
                          type="checkbox"
                          disabled={fieldDisabled}
                          checked={Boolean(val)}
                          onChange={(e) => setCurrent({ ...current, [f.name]: e.target.checked })}
                          className="h-4 w-4 accent-slate-800"
                        />
                        <span className="font-mono uppercase text-[0.65rem] tracking-[0.2em] text-ink/70">{f.label}</span>
                      </label>
                    );
                  }
                  if (f.type === "number") {
                    return (
                      <div key={f.name} className={cs}>
                        <span className={labelCls}>{f.label}</span>
                        <input
                          type="number"
                          disabled={fieldDisabled}
                          className={inputCls}
                          value={val}
                          onChange={(e) => setCurrent({ ...current, [f.name]: e.target.value === "" ? "" : Number(e.target.value) })}
                        />
                      </div>
                    );
                  }
                  if (f.type === "textarea") {
                    return (
                      <div key={f.name} className={cs || "md:col-span-2"}>
                        <span className={labelCls}>{f.label}</span>
                        <textarea
                          rows={f.rows || 5}
                          disabled={fieldDisabled}
                          className={inputCls}
                          value={val}
                          onChange={(e) => setCurrent({ ...current, [f.name]: e.target.value })}
                        />
                      </div>
                    );
                  }
                  if (f.type === "select") {
                    const opts = draftOnly && f.name === "status" ? ["draft"] : f.options;
                    return (
                      <div key={f.name} className={cs}>
                        <span className={labelCls}>{f.label}</span>
                        <select
                          disabled={fieldDisabled}
                          className={inputCls}
                          value={draftOnly && f.name === "status" ? "draft" : val}
                          onChange={(e) => setCurrent({ ...current, [f.name]: e.target.value })}
                        >
                          {!(draftOnly && f.name === "status") && <option value="">Select…</option>}
                          {opts.map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      </div>
                    );
                  }
                  if (f.type === "json") {
                    const text = rawJson[f.name] ?? "";
                    const err = jsonErrors[f.name];
                    return (
                      <div key={f.name} className="md:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className={labelCls}>{f.label} (JSON)</span>
                          {err && <span className="font-mono text-[0.6rem] text-red-600">{err}</span>}
                        </div>
                        <textarea
                          rows={f.rows || 6}
                          disabled={fieldDisabled}
                          className={`${inputCls} font-mono ${err ? "border-red-500 focus:border-red-500" : ""}`}
                          value={text}
                          onChange={(e) => {
                            const v = e.target.value;
                            setRawJson((prev) => ({ ...prev, [f.name]: v }));
                            if (!v.trim()) {
                              setJsonErrors((prev) => ({ ...prev, [f.name]: "" }));
                              setCurrent((prev) => ({ ...prev, [f.name]: "" }));
                              return;
                            }
                            try {
                              const parsed = JSON.parse(v);
                              setJsonErrors((prev) => ({ ...prev, [f.name]: "" }));
                              setCurrent((prev) => ({ ...prev, [f.name]: parsed }));
                            } catch (parseErr) {
                              setJsonErrors((prev) => ({ ...prev, [f.name]: "Invalid JSON syntax" }));
                            }
                          }}
                        />
                      </div>
                    );
                  }
                  return (
                    <div key={f.name} className={cs}>
                      <span className={labelCls}>{f.label}</span>
                      <input
                        type={f.type || "text"}
                        disabled={fieldDisabled}
                        placeholder={f.placeholder}
                        className={inputCls}
                        value={val}
                        onChange={(e) => setCurrent({ ...current, [f.name]: e.target.value })}
                      />
                    </div>
                  );
                })}
              </div>

              {(canSaveCurrent || (current.id && canDelete) || msg.text) && (
                <div className="mt-6 flex items-center gap-3 flex-wrap">
                  {canSaveCurrent && (
                    <button disabled={busy} onClick={save} data-testid={`${testidPrefix}-save`} className="inline-flex items-center gap-2 bg-slate-800 text-white pl-5 pr-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900 disabled:opacity-50">
                      <Save size={14} /> {busy ? "Saving…" : draftOnly ? "Save Draft" : "Save"}
                    </button>
                  )}
                  {current.id && canDelete && (
                    <button onClick={() => remove(current)} className="inline-flex items-center gap-2 border border-black/15 px-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white hover:border-ink">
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
          )}
        </div>
      </div>
    </div>
  );
}
