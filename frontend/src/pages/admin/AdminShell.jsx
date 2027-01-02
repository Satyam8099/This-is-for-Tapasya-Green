import { NavLink, Outlet, Navigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Inbox,
  Package,
  FileText,
  Newspaper,
  FileEdit,
  Settings,
  Users,
  ShieldCheck,
  LogOut,
  Image as ImageIcon,
  ExternalLink,
  Lock,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, anyPerms: ["dashboard.view", "enquiries.view"] },
  { to: "/admin/enquiries", label: "Enquiries", icon: Inbox, anyPerms: ["enquiries.view"] },
  { to: "/admin/products", label: "Products", icon: Package, anyPerms: ["products.view"] },
  { to: "/admin/blog", label: "Blog", icon: FileText, anyPerms: ["blog.view", "blog.draft", "blog.publish"] },
  { to: "/admin/news", label: "News & Events", icon: Newspaper, anyPerms: ["news.view"] },
  { to: "/admin/pages", label: "Pages", icon: FileEdit, anyPerms: ["pages.view"] },
  { to: "/admin/media", label: "Media Library", icon: ImageIcon, anyPerms: ["media.view"] },
  { to: "/admin/roles", label: "Roles & Rules", icon: ShieldCheck, adminOnly: true },
  { to: "/admin/users", label: "Users", icon: Users, adminOnly: true },
  { to: "/admin/settings", label: "Settings", icon: Settings, anyPerms: ["settings.view", "settings.edit"] },
];

export function PermissionGate({ anyPerms = [], adminOnly = false, redirectIfDenied = false, children }) {
  const { user, isAdmin, hasAnyPermission } = useAuth();
  if (!user) return <Navigate to="/admin/login" replace />;

  const allowed = adminOnly ? isAdmin : isAdmin || hasAnyPermission(...anyPerms);
  if (allowed) return children;

  const firstAllowed = ADMIN_NAV.find((n) => (n.adminOnly ? isAdmin : isAdmin || hasAnyPermission(...(n.anyPerms || []))));
  if (redirectIfDenied && firstAllowed) {
    return <Navigate to={firstAllowed.to} replace />;
  }

  return (
    <div className="p-8 md:p-12" data-testid="admin-access-denied">
      <div className="max-w-xl bg-white border border-black/10 p-8">
        <div className="inline-flex items-center justify-center w-10 h-10 bg-slate-100 text-tapasya-blue mb-4">
          <Lock size={18} />
        </div>
        <p className="font-mono uppercase text-[0.65rem] tracking-[0.3em] text-tapasya-blue">(Restricted)</p>
        <h1 className="mt-3 font-display font-bold uppercase tracking-tighter text-3xl text-ink">Access Denied</h1>
        <p className="mt-3 text-ink/70 text-sm leading-relaxed">
          Your role <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 text-ink">{user.role_name || user.role}</span> does not have permission to view this section. Ask an administrator to update your role rules if you need access.
        </p>
        {firstAllowed && (
          <Link
            to={firstAllowed.to}
            className="mt-6 inline-flex items-center gap-2 bg-slate-800 text-white px-5 py-2.5 font-mono uppercase text-[0.65rem] tracking-widest hover:bg-slate-900"
          >
            Go to {firstAllowed.label}
          </Link>
        )}
      </div>
    </div>
  );
}

export default function AdminShell() {
  const { user, ready, logout, isAdmin, hasAnyPermission } = useAuth();
  if (!ready) return <div className="min-h-screen grid place-items-center text-ink/60 font-mono text-xs">Loading…</div>;
  if (!user) return <Navigate to="/admin/login" replace />;

  const visibleNav = ADMIN_NAV.filter((n) => (n.adminOnly ? isAdmin : isAdmin || hasAnyPermission(...(n.anyPerms || []))));

  return (
    <div className="min-h-screen flex bg-background" data-testid="admin-shell">
      <aside className="w-64 shrink-0 bg-slate-800 text-white flex flex-col">
        <div className="p-6 border-b border-white/10">
          <Link to="/admin" className="flex items-center gap-3">
            <img src="/logo.png" alt="Prochem Tapasya" className="h-9 w-auto bg-white p-1.5 rounded" />
          </Link>
          <p className="mt-3 font-mono uppercase text-[0.6rem] tracking-[0.25em] text-white/40">Admin Panel</p>
        </div>
        <nav className="p-4 flex-1 overflow-y-auto">
          {visibleNav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-testid={`admin-nav-${n.to.replace("/admin/", "").replace("/admin", "dashboard")}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 mb-1 font-mono uppercase text-[0.7rem] tracking-[0.2em] transition-colors ${
                  isActive ? "bg-white text-tapasya-blue" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <n.icon size={14} /> {n.label}
            </NavLink>
          ))}
          {visibleNav.length === 0 && (
            <p className="px-3 py-2 text-xs text-white/50 font-mono">No sections enabled for your role.</p>
          )}
        </nav>
        <div className="p-4 border-t border-white/10">
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="mb-3 w-full flex items-center justify-center gap-2 border border-white/20 py-2 font-mono uppercase text-[0.6rem] tracking-[0.2em] text-white/80 hover:bg-white/10"
          >
            <ExternalLink size={12} /> View Live Site
          </Link>
          <p className="font-mono text-[0.65rem] text-white/50 truncate">{user.email}</p>
          <p className="font-mono uppercase text-[0.55rem] tracking-widest text-white/80">{user.role_name || user.role}</p>
          <button
            data-testid="admin-logout"
            onClick={logout}
            className="mt-3 w-full flex items-center justify-center gap-2 border border-white/20 py-2 font-mono uppercase text-[0.65rem] tracking-[0.2em] text-white/80 hover:bg-white/5"
          >
            <LogOut size={12} /> Logout
          </button>
          <p className="mt-4 pt-4 border-t border-white/10 font-mono uppercase text-[0.55rem] tracking-widest text-white/40 leading-relaxed">
            A digital experience by{" "}
            <a
              href="https://www.adcommedia.in"
              target="_blank"
              rel="noreferrer"
              data-testid="admin-adcom"
              className="text-white hover:underline"
            >
              Adcom Media
            </a>
          </p>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
