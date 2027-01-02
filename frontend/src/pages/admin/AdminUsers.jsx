import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { UserPlus, Trash2, ShieldCheck } from "lucide-react";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [msg, setMsg] = useState({ text: "", error: false });
  const [form, setForm] = useState({ email: "", password: "", name: "", role: "manager" });

  const load = async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/roles"),
      ]);
      setUsers(usersRes.data || []);
      const roleList = rolesRes.data || [];
      setRoles(roleList);
      setForm((prev) => {
        if (roleList.some((r) => r.key === prev.role)) return prev;
        return { ...prev, role: roleList.find((r) => r.key === "manager")?.key || roleList[0]?.key || "manager" };
      });
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to load users", error: true });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const roleMap = useMemo(() => Object.fromEntries(roles.map((r) => [r.key, r])), [roles]);

  const roleSummary = (roleKey) => {
    const r = roleMap[roleKey];
    if (!r) return "No role definition";
    if (r.key === "admin") return "Full unrestricted access";
    const perms = r.permissions || [];
    if (perms.length === 0) return "No permissions";
    const hasWrite = perms.some((p) => !p.endsWith(".view") && p !== "blog.draft");
    if (!hasWrite && perms.includes("blog.draft")) return `${perms.length} rules · View + Blog Draft`;
    if (!hasWrite) return `${perms.length} rules · View Only`;
    return `${perms.length} rules enabled`;
  };

  const add = async (e) => {
    e.preventDefault();
    setMsg({ text: "", error: false });
    try {
      await api.post("/admin/users", form);
      setForm({ email: "", password: "", name: "", role: form.role || "manager" });
      setMsg({ text: "User created and role assigned", error: false });
      await load();
      setTimeout(() => setMsg({ text: "", error: false }), 2500);
    } catch (er) {
      setMsg({ text: formatApiError(er.response?.data?.detail) || "Failed to create user", error: true });
    }
  };

  const changeRole = async (u, role) => {
    const targetName = roleMap[role]?.name || role;
    if (!window.confirm(`Change ${u.email} role to ${targetName}?`)) return;
    setMsg({ text: "", error: false });
    try {
      await api.patch(`/admin/users/${u.id}`, { role });
      setMsg({ text: `Updated ${u.email} to ${targetName}`, error: false });
      await load();
      setTimeout(() => setMsg({ text: "", error: false }), 2500);
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to update role", error: true });
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.email}?`)) return;
    setMsg({ text: "", error: false });
    try {
      await api.delete(`/admin/users/${u.id}`);
      await load();
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to delete user", error: true });
    }
  };

  const resetPassword = async (u) => {
    const p = window.prompt(`New password for ${u.email} (min 6 chars):`);
    if (!p) return;
    setMsg({ text: "", error: false });
    try {
      await api.patch(`/admin/users/${u.id}`, { password: p });
      setMsg({ text: `Password updated for ${u.email}`, error: false });
      setTimeout(() => setMsg({ text: "", error: false }), 2500);
    } catch (e) {
      setMsg({ text: formatApiError(e.response?.data?.detail) || "Failed to reset password", error: true });
    }
  };

  const inputCls = "w-full bg-white border border-black/15 px-4 py-2.5 font-mono text-sm focus:outline-none focus:border-tapasya-blue";

  return (
    <div className="p-8 md:p-12" data-testid="admin-users">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">(Team)</p>
          <h1 className="mt-4 font-display font-bold uppercase tracking-tighter leading-none text-4xl md:text-5xl text-ink">
            Users & Assignments
          </h1>
          <p className="mt-4 text-ink/60 max-w-2xl">
            Create team accounts and assign any system or custom role. Only admins can manage users and roles.
          </p>
        </div>
        <Link
          to="/admin/roles"
          className="inline-flex items-center gap-2 border border-black/15 bg-white px-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest text-ink/70 hover:border-tapasya-blue hover:text-tapasya-blue"
        >
          <ShieldCheck size={14} /> Manage Roles & Rules
        </Link>
      </div>

      <form onSubmit={add} data-testid="new-user-form" className="mt-8 grid grid-cols-1 md:grid-cols-5 gap-3 bg-white border border-black/10 p-5 max-w-5xl">
        <input
          required
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className={inputCls}
          data-testid="user-email"
        />
        <input
          required
          minLength={6}
          type="text"
          placeholder="Password (min 6)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className={inputCls}
          data-testid="user-password"
        />
        <input
          type="text"
          placeholder="Name (optional)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputCls}
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className={inputCls}
          data-testid="user-role"
        >
          {roles.map((r) => (
            <option key={r.key} value={r.key}>
              {r.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          data-testid="add-user"
          className="inline-flex items-center justify-center gap-2 bg-slate-800 text-white py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900"
        >
          <UserPlus size={14} /> Add User
        </button>
      </form>
      {form.role && roleMap[form.role] && (
        <p className="mt-2 font-mono text-[0.65rem] text-ink/55 max-w-5xl">
          Selected role rule: <span className="text-ink/80">{roleSummary(form.role)}</span>
          {roleMap[form.role].description ? ` — ${roleMap[form.role].description}` : ""}
        </p>
      )}
      {msg.text && (
        <p className={`mt-3 text-sm font-mono max-w-5xl ${msg.error ? "text-red-600" : "text-green-600"}`}>
          {msg.text}
        </p>
      )}

      <div className="mt-8 bg-white border border-black/10 overflow-x-auto max-w-6xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white font-mono uppercase text-[0.6rem] tracking-[0.2em]">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Assigned Role</th>
              <th className="px-4 py-3">Access Rules</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === (me.id || me._id);
              return (
                <tr key={u.id} className="border-t border-black/10">
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 text-ink/70">{u.name}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      data-testid={`user-role-select-${u.email}`}
                      onChange={(e) => changeRole(u, e.target.value)}
                      disabled={isSelf}
                      className="bg-transparent border border-black/15 px-2 py-1 font-mono text-xs disabled:opacity-60"
                    >
                      {!roleMap[u.role] && <option value={u.role}>{u.role_name || u.role}</option>}
                      {roles.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 font-mono text-[0.65rem] text-ink/60">
                    {roleSummary(u.role)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink/50">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-right flex gap-3 justify-end">
                    <button
                      onClick={() => resetPassword(u)}
                      className="font-mono uppercase text-[0.6rem] tracking-widest text-ink/60 hover:text-tapasya-blue"
                    >
                      Reset PW
                    </button>
                    {!isSelf && (
                      <button
                        onClick={() => remove(u)}
                        className="text-ink/40 hover:text-red-600"
                        title="Delete user"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
