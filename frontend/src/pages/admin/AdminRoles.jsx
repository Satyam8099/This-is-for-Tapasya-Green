import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { ShieldCheck, Plus, Save, Trash2, Lock, Users, CheckSquare, Square, Info } from "lucide-react";

const slugifyKey = (name = "") =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "");

const emptyRoleDraft = () => ({
  id: null,
  key: "",
  name: "",
  description: "",
  permissions: [],
  is_system: false,
  user_count: 0,
  keyTouched: false,
});

export default function AdminRoles() {
  const { refreshMe } = useAuth();
  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState({ groups: [], all: [] });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: "", error: false });

  const loadAll = useCallback(async (preferredKey = null) => {
    setLoading(true);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        api.get("/admin/roles"),
        api.get("/admin/permissions"),
      ]);
      const roleList = Array.isArray(rolesRes.data) ? rolesRes.data : [];
      setRoles(roleList);
      setCatalog(permsRes.data || { groups: [], all: [] });
      setSelected((prev) => {
        const targetKey = preferredKey || prev?.key;
        if (targetKey) {
          const found = roleList.find((r) => r.key === targetKey);
          if (found) return { ...found, keyTouched: true };
        }
        return roleList[0] ? { ...roleList[0], keyTouched: true } : emptyRoleDraft();
      });
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to load roles", error: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const allKeys = useMemo(() => catalog.all || [], [catalog]);
  const viewOnlyKeys = useMemo(() => allKeys.filter((p) => p.endsWith(".view")), [allKeys]);
  const managerPresetKeys = useMemo(
    () => Array.from(new Set([...viewOnlyKeys, "blog.draft"])).filter((p) => allKeys.includes(p)),
    [allKeys, viewOnlyKeys],
  );
  const editorPresetKeys = useMemo(
    () =>
      [
        "dashboard.view",
        "enquiries.view",
        "products.view",
        "products.create",
        "products.edit",
        "blog.view",
        "blog.draft",
        "blog.publish",
        "news.view",
        "news.create",
        "news.edit",
        "pages.view",
        "pages.edit",
        "media.view",
        "media.upload",
      ].filter((p) => allKeys.includes(p)),
    [allKeys],
  );

  const isLockedAdmin = selected?.key === "admin" && Boolean(selected?.id);
  const isNew = Boolean(selected && !selected.id);
  const selectedPermSet = useMemo(() => new Set(selected?.permissions || []), [selected]);

  const togglePerm = (permKey) => {
    if (!selected || isLockedAdmin) return;
    const next = new Set(selected.permissions || []);
    if (next.has(permKey)) {
      next.delete(permKey);
    } else {
      next.add(permKey);
      // Convenience: granting an action on a module automatically grants view access on that module.
      const [resource, action] = permKey.split(".");
      const viewKey = `${resource}.view`;
      if (action !== "view" && allKeys.includes(viewKey)) {
        next.add(viewKey);
      }
    }
    setSelected({ ...selected, permissions: Array.from(next) });
  };

  const toggleGroupAll = (group) => {
    if (!selected || isLockedAdmin) return;
    const groupKeys = group.actions.map((a) => `${group.key}.${a.key}`);
    const next = new Set(selected.permissions || []);
    const allChecked = groupKeys.every((k) => next.has(k));
    groupKeys.forEach((k) => {
      if (allChecked) next.delete(k);
      else next.add(k);
    });
    setSelected({ ...selected, permissions: Array.from(next) });
  };

  const applyPreset = (keys) => {
    if (!selected || isLockedAdmin) return;
    setSelected({ ...selected, permissions: [...keys] });
    setMsg({ text: "", error: false });
  };

  const save = async () => {
    if (!selected) return;
    const name = (selected.name || "").trim();
    const key = slugifyKey(selected.key || name);
    if (!name) {
      setMsg({ text: "Role name is required", error: true });
      return;
    }
    if (!key) {
      setMsg({ text: "Valid role key is required", error: true });
      return;
    }

    setBusy(true);
    setMsg({ text: "", error: false });
    try {
      if (isNew) {
        const res = await api.post("/admin/roles", {
          key,
          name,
          description: selected.description || "",
          permissions: selected.permissions || [],
        });
        setMsg({ text: `Role "${res.data.name}" created`, error: false });
        await loadAll(res.data.key);
      } else {
        const res = await api.patch(`/admin/roles/${selected.id}`, {
          name,
          description: selected.description || "",
          permissions: selected.permissions || [],
        });
        setMsg({ text: `Saved rules for "${res.data.name}"`, error: false });
        await loadAll(res.data.key);
      }
      refreshMe();
      setTimeout(() => setMsg({ text: "", error: false }), 2500);
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to save role", error: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (role) => {
    if (!role?.id || role.is_system) return;
    if (!window.confirm(`Delete custom role "${role.name}"?`)) return;
    setBusy(true);
    setMsg({ text: "", error: false });
    try {
      await api.delete(`/admin/roles/${role.id}`);
      setMsg({ text: `Deleted role "${role.name}"`, error: false });
      await loadAll();
      setTimeout(() => setMsg({ text: "", error: false }), 2500);
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to delete role", error: true });
    } finally {
      setBusy(false);
    }
  };

  const hasBlogDraftOnly = selectedPermSet.has("blog.draft") && !selectedPermSet.has("blog.publish");
  const inputCls = "w-full bg-white border border-black/15 px-3 py-2 font-mono text-sm focus:outline-none focus:border-tapasya-blue disabled:bg-slate-50 disabled:text-ink/50";
  const labelCls = "font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 block mb-1";

  return (
    <div className="p-8 md:p-12" data-testid="admin-roles">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">(Access Control)</p>
          <h1 className="mt-4 font-display font-bold uppercase tracking-tighter leading-none text-4xl md:text-5xl text-ink">
            Roles & Rules
          </h1>
          <p className="mt-4 text-ink/60 max-w-2xl">
            Create custom roles and define exact permissions for every section. Changes apply immediately to all users assigned to a role.
          </p>
        </div>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 border border-black/15 bg-white px-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest text-ink/70 hover:border-tapasya-blue hover:text-tapasya-blue"
        >
          <Users size={14} /> Assign Roles to Users
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Roles List */}
        <div className="lg:col-span-4 bg-white border border-black/10 h-fit">
          <div className="p-4 border-b border-black/10 flex items-center justify-between">
            <span className="font-mono uppercase text-[0.65rem] tracking-widest text-ink/50">
              Roles ({roles.length})
            </span>
            <button
              type="button"
              data-testid="role-new-btn"
              onClick={() => {
                setSelected(emptyRoleDraft());
                setMsg({ text: "", error: false });
              }}
              className="inline-flex items-center gap-1 text-tapasya-blue font-mono uppercase text-[0.6rem] tracking-widest hover:underline"
            >
              <Plus size={12} /> New Role
            </button>
          </div>
          {loading && roles.length === 0 ? (
            <div className="p-6 text-sm text-ink/50 font-mono">Loading roles…</div>
          ) : (
            <ul>
              {roles.map((r) => {
                const isActive = !isNew && selected?.id === r.id;
                return (
                  <li key={r.id} className={`border-b border-black/5 ${isActive ? "bg-slate-800/5" : "hover:bg-black/[0.02]"}`}>
                    <button
                      type="button"
                      data-testid={`role-item-${r.key}`}
                      onClick={() => {
                        setSelected({ ...r, keyTouched: true });
                        setMsg({ text: "", error: false });
                      }}
                      className="w-full text-left px-4 py-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display uppercase tracking-tight text-base text-ink flex items-center gap-2">
                          {r.key === "admin" ? <Lock size={13} className="text-tapasya-blue" /> : <ShieldCheck size={13} className="text-ink/40" />}
                          {r.name}
                        </span>
                        {r.is_system && (
                          <span className="font-mono uppercase text-[0.55rem] tracking-widest bg-slate-100 text-ink/60 px-1.5 py-0.5">
                            System
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[0.6rem] tracking-widest text-ink/45">
                        {r.key} · {r.user_count} {r.user_count === 1 ? "user" : "users"} · {r.key === "admin" ? "Full access" : `${(r.permissions || []).length}/${allKeys.length} rules`}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Role Editor */}
        <div className="lg:col-span-8">
          {!selected ? (
            <div className="bg-white border border-black/10 p-6 text-ink/50">Select a role or click <b>New Role</b>.</div>
          ) : (
            <div className="bg-white border border-black/10 p-6 space-y-6">
              <div className="flex items-start justify-between flex-wrap gap-3 border-b border-black/10 pb-4">
                <div>
                  <p className="font-mono uppercase text-[0.6rem] tracking-[0.25em] text-tapasya-blue">
                    {isNew ? "Create New Role" : selected.is_system ? "System Role" : "Custom Role"}
                  </p>
                  <h2 className="mt-1 font-display uppercase tracking-tight text-2xl text-ink">
                    {isNew ? (selected.name || "Untitled Role") : selected.name}
                  </h2>
                </div>
                {!isNew && !selected.is_system && (
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="role-delete-btn"
                    onClick={() => remove(selected)}
                    className="inline-flex items-center gap-1.5 border border-black/15 px-3 py-2 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-red-600 hover:text-white hover:border-red-600"
                  >
                    <Trash2 size={12} /> Delete Role
                  </button>
                )}
              </div>

              {isLockedAdmin && (
                <div className="bg-slate-50 border border-slate-200 px-4 py-3 flex items-start gap-2.5 text-sm text-ink/75">
                  <Lock size={15} className="text-tapasya-blue shrink-0 mt-0.5" />
                  <span>
                    The <b>Admin</b> role always retains full permissions across every module as well as User & Role management, so administrators can never lock themselves out.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className={labelCls}>Role Name</span>
                  <input
                    data-testid="role-name-input"
                    className={inputCls}
                    placeholder="e.g. Content Editor"
                    value={selected.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setSelected((prev) => ({
                        ...prev,
                        name,
                        key: isNew && !prev.keyTouched ? slugifyKey(name) : prev.key,
                      }));
                    }}
                  />
                </div>
                <div>
                  <span className={labelCls}>Role Key (slug)</span>
                  <input
                    data-testid="role-key-input"
                    className={inputCls}
                    placeholder="e.g. content_editor"
                    disabled={!isNew}
                    value={selected.key}
                    onChange={(e) => setSelected({ ...selected, key: slugifyKey(e.target.value), keyTouched: true })}
                  />
                </div>
                <div className="md:col-span-2">
                  <span className={labelCls}>Description</span>
                  <input
                    data-testid="role-desc-input"
                    className={inputCls}
                    placeholder="Describe what users with this role are allowed to do"
                    value={selected.description || ""}
                    onChange={(e) => setSelected({ ...selected, description: e.target.value })}
                  />
                </div>
              </div>

              {/* Quick Presets */}
              {!isLockedAdmin && (
                <div className="flex items-center flex-wrap gap-2 pt-2">
                  <span className="font-mono uppercase text-[0.6rem] tracking-[0.2em] text-ink/50 mr-2">Presets:</span>
                  <button
                    type="button"
                    onClick={() => applyPreset(viewOnlyKeys)}
                    className="border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white"
                  >
                    View Only
                  </button>
                  <button
                    type="button"
                    data-testid="preset-manager"
                    onClick={() => applyPreset(managerPresetKeys)}
                    className="border border-tapasya-blue/40 bg-tapasya-blue/5 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-tapasya-blue hover:bg-tapasya-blue hover:text-white"
                  >
                    View + Blog Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(editorPresetKeys)}
                    className="border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white"
                  >
                    Content Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(allKeys)}
                    className="border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/70 hover:bg-slate-800 hover:text-white"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset([])}
                    className="border border-black/15 px-3 py-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/60 hover:bg-red-600 hover:text-white hover:border-red-600"
                  >
                    Clear All
                  </button>
                </div>
              )}

              {/* Permission Rules Matrix */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>
                    Permission Rules ({isLockedAdmin ? allKeys.length : selectedPermSet.size} / {allKeys.length} enabled)
                  </span>
                </div>

                {catalog.groups.map((group) => {
                  const groupKeys = group.actions.map((a) => `${group.key}.${a.key}`);
                  const allChecked = isLockedAdmin || groupKeys.every((k) => selectedPermSet.has(k));

                  return (
                    <div key={group.key} className="border border-black/10 p-4 bg-slate-50/40">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-display uppercase tracking-tight text-base text-ink">{group.label}</h3>
                          <p className="text-xs text-ink/55 mt-0.5">{group.description}</p>
                        </div>
                        {!isLockedAdmin && (
                          <button
                            type="button"
                            onClick={() => toggleGroupAll(group)}
                            className="shrink-0 inline-flex items-center gap-1.5 font-mono uppercase text-[0.6rem] tracking-widest text-ink/60 hover:text-tapasya-blue"
                          >
                            {allChecked ? <CheckSquare size={13} className="text-tapasya-blue" /> : <Square size={13} />}
                            {allChecked ? "Clear" : "All"}
                          </button>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {group.actions.map((action) => {
                          const permKey = `${group.key}.${action.key}`;
                          const checked = isLockedAdmin || selectedPermSet.has(permKey);
                          return (
                            <label
                              key={permKey}
                              data-testid={`perm-${permKey}`}
                              className={`flex items-start gap-2.5 p-2.5 border transition-colors ${
                                checked
                                  ? "border-tapasya-blue/50 bg-white text-ink"
                                  : "border-black/10 bg-white/60 text-ink/60"
                              } ${isLockedAdmin ? "cursor-default" : "cursor-pointer hover:border-tapasya-blue"}`}
                            >
                              <input
                                type="checkbox"
                                className="mt-0.5 h-4 w-4 accent-slate-800 shrink-0"
                                checked={checked}
                                disabled={isLockedAdmin}
                                onChange={() => togglePerm(permKey)}
                              />
                              <span className="min-w-0">
                                <span className="block font-mono uppercase text-[0.6rem] tracking-widest font-medium">
                                  {action.label}
                                </span>
                                <span className="block text-[0.7rem] text-ink/50 leading-snug mt-0.5">
                                  {action.description}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {group.key === "blog" && hasBlogDraftOnly && !isLockedAdmin && (
                        <div className="mt-3 bg-amber-50 border border-amber-200 px-3 py-2 flex items-start gap-2 text-xs text-amber-900">
                          <Info size={14} className="shrink-0 mt-0.5" />
                          <span>
                            <b>Draft-Only Rule Active:</b> Users with this role can create and edit blog drafts, but cannot publish posts or modify already-published articles.
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="border border-dashed border-black/15 px-4 py-3 flex items-center justify-between gap-4 bg-white">
                  <div>
                    <p className="font-mono uppercase text-[0.6rem] tracking-widest text-ink/60">Users & Role Management</p>
                    <p className="text-xs text-ink/50 mt-0.5">Reserved strictly for the Admin role to prevent privilege escalation.</p>
                  </div>
                  <span className="font-mono uppercase text-[0.55rem] tracking-widest bg-slate-100 text-ink/60 px-2 py-1 shrink-0">
                    Admin Only
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  disabled={busy}
                  data-testid="role-save-btn"
                  onClick={save}
                  className="inline-flex items-center gap-2 bg-slate-800 text-white px-5 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900 disabled:opacity-50"
                >
                  <Save size={14} /> {busy ? "Saving…" : isNew ? "Create Role" : "Save Role Rules"}
                </button>
                {msg.text && (
                  <span
                    data-testid="role-msg"
                    className={`font-mono uppercase text-[0.6rem] tracking-widest ${msg.error ? "text-red-600" : "text-green-600"}`}
                  >
                    {msg.text}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
