import { useEffect, useRef, useState } from "react";
import api, { resolveAssetUrl } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Upload, Trash2, Copy, Check, FileText, ExternalLink, Image as ImageIcon } from "lucide-react";

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const FOLDERS = ["products", "pages", "blog", "news", "documents", "general"];

export default function AdminMedia() {
  const { hasPermission } = useAuth();
  const canUpload = hasPermission("media.upload");
  const canDelete = hasPermission("media.delete");
  const [files, setFiles] = useState([]);
  const [kind, setKind] = useState("all");
  const [folder, setFolder] = useState("documents");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [msg, setMsg] = useState("");
  const inputRef = useRef(null);

  const load = async () => {
    const params = kind !== "all" ? { kind } : {};
    const r = await api.get("/admin/uploads", { params });
    setFiles(r.data);
  };

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const onPick = async (e) => {
    if (!canUpload) return;
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (!selected.length) return;
    setBusy(true);
    setMsg("");
    try {
      for (const f of selected) {
        const fd = new FormData();
        fd.append("file", f);
        fd.append("folder", folder);
        await api.post("/admin/uploads", fd);
      }
      setMsg(`Uploaded ${selected.length} file${selected.length > 1 ? "s" : ""}`);
      await load();
      setTimeout(() => setMsg(""), 2500);
    } catch (err) {
      setMsg(err.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const copyUrl = async (file) => {
    try {
      await navigator.clipboard.writeText(file.url);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(""), 1500);
    } catch {
      window.prompt("Copy this file URL:", file.url);
    }
  };

  const remove = async (file) => {
    if (!canDelete) return;
    if (!window.confirm(`Delete "${file.original_filename}" permanently from MongoDB GridFS?`)) return;
    await api.delete(`/admin/uploads/${file.id}`);
    await load();
  };

  return (
    <div className="p-8 md:p-12" data-testid="admin-media">
      <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">(MongoDB GridFS)</p>
      <div className="mt-4 flex items-end justify-between flex-wrap gap-6">
        <h1 className="font-display font-bold uppercase tracking-tighter leading-none text-4xl md:text-5xl text-ink">
          Media Library
        </h1>
        {canUpload ? (
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              className="bg-white border border-black/15 px-3 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest focus:outline-none focus:border-tapasya-blue"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>Folder: {f}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              data-testid="media-upload-btn"
              className="inline-flex items-center gap-2 bg-slate-800 text-white px-5 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900 disabled:opacity-50"
            >
              <Upload size={14} /> {busy ? "Uploading…" : "Upload Images / PDFs"}
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
              className="hidden"
              onChange={onPick}
            />
          </div>
        ) : !canDelete ? (
          <span className="font-mono uppercase text-[0.6rem] tracking-widest bg-slate-100 border border-black/10 text-ink/70 px-3 py-1.5">
            View-Only Access
          </span>
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2">
          {[
            { k: "all", l: "All" },
            { k: "image", l: "Images" },
            { k: "pdf", l: "PDFs" },
            { k: "document", l: "Docs" },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setKind(t.k)}
              className={`px-4 py-2 font-mono uppercase text-[0.65rem] tracking-[0.2em] border ${
                kind === t.k ? "border-tapasya-blue bg-slate-800 text-white" : "border-black/15 text-ink/70 hover:border-ink"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>
        {msg && <span className="font-mono uppercase text-[0.65rem] tracking-widest text-green-600">{msg}</span>}
      </div>

      {files.length === 0 ? (
        <div className="mt-8 bg-white border border-black/10 p-10 text-center text-ink/50">
          No files uploaded to GridFS yet. Upload JPG, PNG, WEBP, GIF, PDF, DOC/DOCX, or XLS/XLSX (max 15 MB each).
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {files.map((f) => {
            const isImage = (f.content_type || "").startsWith("image/");
            const fullUrl = resolveAssetUrl(f.url);
            return (
              <div key={f.id} className="bg-white border border-black/10 flex flex-col overflow-hidden">
                <div className="aspect-[4/3] bg-slate-100 border-b border-black/10 flex items-center justify-center overflow-hidden">
                  {isImage ? (
                    <img src={fullUrl} alt={f.original_filename} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-ink/40">
                      <FileText size={36} />
                      <span className="font-mono uppercase text-[0.6rem] tracking-widest">
                        {f.original_filename.split(".").pop() || "FILE"}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-ink truncate" title={f.original_filename}>
                      {f.original_filename}
                    </p>
                    <p className="mt-1 font-mono uppercase text-[0.55rem] tracking-widest text-ink/40 flex items-center gap-2">
                      {isImage ? <ImageIcon size={10} /> : <FileText size={10} />}
                      {f.folder} · {formatSize(f.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyUrl(f)}
                      className="flex-1 inline-flex items-center justify-center gap-1 border border-black/15 px-2 py-1.5 font-mono uppercase text-[0.55rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white"
                    >
                      {copiedId === f.id ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy URL</>}
                    </button>
                    <a
                      href={fullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center border border-black/15 p-1.5 text-ink/70 hover:border-tapasya-blue hover:text-tapasya-blue"
                      title="Open file"
                    >
                      <ExternalLink size={12} />
                    </a>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => remove(f)}
                        className="inline-flex items-center justify-center border border-black/15 p-1.5 text-ink/70 hover:bg-red-600 hover:text-white hover:border-red-600"
                        title="Delete file"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
