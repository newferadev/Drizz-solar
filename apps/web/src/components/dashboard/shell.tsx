import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useAuthStore } from "@/stores/auth";
import { http, apiGet } from "@/lib/api";
import { cn, initials } from "@/lib/utils";
import { whatsappLink } from "@/lib/content";

export interface NavItem {
  to: string;
  label: string;
  icon: typeof Bell;
  end?: boolean;
  badge?: number;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

function SidebarContent({ groups, base, label }: { groups: NavGroup[]; base: string; label: string }) {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const clear = useAuthStore((state) => state.clear);
  const [menuOpen, setMenuOpen] = useState(false);

  const logout = async () => {
    try {
      await http.post("/auth/logout");
    } catch {
      // Clear the local session even when the network request fails.
    }
    clear();
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-brand-950 text-white">
      <div className="pointer-events-none absolute -right-16 top-10 h-52 w-52 rounded-full bg-sun-500/15 blur-3xl" />
      <div className="relative flex h-[68px] shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Logo light />
        <span className="rounded-full border border-sun-500/30 bg-sun-500/10 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wider text-sun-400">{label}</span>
      </div>
      <nav className="relative flex-1 overflow-y-auto px-3 py-5 hide-scrollbar" aria-label={`${label} navigation`}>
        {groups.map((group) => (
          <div key={group.label ?? "main"} className="mb-6">
            {group.label ? <p className="mb-2 px-3 text-[8px] font-extrabold uppercase tracking-[0.2em] text-white/25">{group.label}</p> : null}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-semibold transition",
                      isActive ? "text-white" : "text-white/45 hover:bg-white/[0.06] hover:text-white/85",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <motion.span
                          layoutId={`nav-bg-${base}`}
                          className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-inset ring-white/10"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      ) : null}
                      <item.icon className={cn("relative h-4 w-4 shrink-0 transition", isActive ? "text-sun-400" : "text-white/35 group-hover:text-white/70")} />
                      <span className="relative flex-1">{item.label}</span>
                      {item.badge ? <span className="relative rounded-full bg-sun-rise px-1.5 py-0.5 text-[8px] font-bold text-brand-950">{item.badge}</span> : null}
                      {isActive ? <span className="relative h-1.5 w-1.5 rounded-full bg-sun-400" /> : null}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="relative shrink-0 border-t border-white/10 p-3">
        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="mb-3 flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2.5 text-[10px] font-semibold text-white/55 transition hover:bg-white/10 hover:text-white">
          <MessageCircle className="h-3.5 w-3.5 text-sun-400" /> Need help? Chat with us
        </a>
        <div className="relative">
          <button type="button" onClick={() => setMenuOpen((value) => !value)} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.06]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sun-rise text-[10px] font-bold text-brand-950">{initials(user?.firstName, user?.lastName)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11px] font-bold text-white">{user?.firstName} {user?.lastName}</span>
              <span className="block truncate text-[9px] text-white/35">{user?.email}</span>
            </span>
            <ChevronDown className={cn("h-3.5 w-3.5 text-white/35 transition", menuOpen && "rotate-180")} />
          </button>
          <AnimatePresence>
            {menuOpen ? (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-xl border border-white/10 bg-brand-900 p-1 shadow-lift"
              >
                <Link to={`${base}/profile`} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-semibold text-white/60 hover:bg-white/10 hover:text-white">
                  <Settings className="h-3.5 w-3.5" /> Account settings
                </Link>
                <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-semibold text-white/60 hover:bg-white/10 hover:text-white">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to website
                </Link>
                <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-semibold text-red-300 hover:bg-red-500/10">
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Topbar({ base, label, groups }: { base: string; label: string; groups: NavGroup[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const [unread, setUnread] = useState(0);

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    const loadUnread = () =>
      apiGet<Array<{ readAt: string | null }>>("/notifications")
        .then((items) => setUnread(items.filter((item) => !item.readAt).length))
        .catch(() => undefined);
    void loadUnread();
    const timer = window.setInterval(loadUnread, 60_000);
    return () => window.clearInterval(timer);
  }, [location.pathname]);

  const crumb = location.pathname.replace(base, "").split("/").filter(Boolean).pop();

  return (
    <header className="sticky top-0 z-50 flex h-[68px] items-center justify-between gap-4 border-b border-line bg-paper/85 px-4 backdrop-blur-xl sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={() => setMobileOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white lg:hidden" aria-label="Open dashboard menu">
          <Menu className="h-4 w-4" />
        </button>
        <div className="hidden items-center gap-2 text-[11px] text-muted sm:flex">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-brand-700">{label}</span>
          <span className="text-muted/40">/</span>
          <span className="font-semibold capitalize text-ink">{crumb ? crumb.replaceAll("-", " ") : "Overview"}</span>
        </div>
        <span className="truncate text-xs font-semibold capitalize sm:hidden">{crumb ? crumb.replaceAll("-", " ") : "Overview"}</span>
      </div>
      <div className="flex items-center gap-2">
        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[10px] font-bold text-muted transition hover:text-brand-700 sm:flex">
          <MessageCircle className="h-3.5 w-3.5 text-brand-500" /> Support
        </a>
        <Link to={`${base}/notifications`} className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:text-brand-700" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unread ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sun-500 px-1 text-[8px] font-bold text-brand-950">{unread}</span> : null}
        </Link>
        <Link to={`${base}/profile`} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-950 text-[10px] font-bold text-sun-400 ring-2 ring-white" aria-label="Profile">
          {initials(user?.firstName, user?.lastName)}
        </Link>
      </div>

      {createPortal(
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] lg:hidden">
              <button type="button" className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
              <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="absolute bottom-0 left-0 top-0 w-[85%] max-w-xs">
                <button type="button" className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white" onClick={() => setMobileOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
                <SidebarContent groups={groups} base={base} label={label} />
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body
      )}
    </header>
  );
}

export function DashboardShell({ base, label, groups }: { base: string; label: string; groups: NavGroup[] }) {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-[236px] lg:block">
        <SidebarContent groups={groups} base={base} label={label} />
      </aside>
      <div className="lg:pl-[236px]">
        <Topbar base={base} label={label} groups={groups} />
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
