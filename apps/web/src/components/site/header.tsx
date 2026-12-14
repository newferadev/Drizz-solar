import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, Sparkles, UserRound, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";

const links = [
  { to: "/solutions", label: "What we do" },
  { to: "/projects", label: "Our work" },
  { to: "/about", label: "About us" },
  { to: "/faq", label: "Questions" },
  { to: "/contact", label: "Contact" },
];

const ticker = [
  "Free estimate",
  "Clear quote before work",
  "Lagos homes, shops & offices",
  "Support after installation",
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="hidden border-b border-brand-950/10 bg-brand-950 text-white sm:block">
        <div className="page-shell flex h-9 items-center justify-between gap-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
            <Sparkles className="h-3 w-3 shrink-0 text-sun-400" />
            <div className="relative flex-1 overflow-hidden">
              <motion.div
                className="flex w-max gap-8"
                animate={{ x: ["0%", "-50%"] }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
              >
                {[...ticker, ...ticker].map((item, index) => (
                  <span key={`${item}-${index}`} className="flex items-center gap-8 whitespace-nowrap">
                    {item}
                    <span className="h-1 w-1 rounded-full bg-sun-500" />
                  </span>
                ))}
              </motion.div>
            </div>
          </div>
          <div className="hidden shrink-0 items-center gap-4 text-[10px] font-semibold text-white/50 md:flex">
            <span>Lagos, Nigeria</span>
            <span className="h-3 w-px bg-white/15" />
            <span>Mon–Sat, 8am–6pm</span>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-300",
          scrolled ? "border-b border-line/80 bg-paper/85 backdrop-blur-xl" : "border-b border-transparent bg-paper",
        )}
      >
        <div className={cn("page-shell flex items-center justify-between gap-4 transition-all duration-300", scrolled ? "h-[68px]" : "h-[78px]")}>
          <Logo hideTextOnMobile />

          <nav
            className="hidden items-center gap-1 rounded-full border border-line/80 bg-white/70 p-1.5 shadow-soft backdrop-blur-xl lg:flex"
            aria-label="Main navigation"
          >
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "relative rounded-full px-4 py-2 text-[12.5px] font-bold transition-colors",
                    isActive ? "text-white" : "text-muted hover:text-ink",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-brand-950"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    ) : null}
                    <span className="relative">{link.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link to={user ? (user.role === "CUSTOMER" ? "/portal" : "/admin") : "/login"}>
              <Button variant="ghost" size="sm" className="gap-2">
                <UserRound className="h-4 w-4" />
                {user ? (user.role === "CUSTOMER" ? "My portal" : "Admin") : "Sign in"}
              </Button>
            </Link>
            <Link to="/calculator">
              <Button variant="sun" size="sm" className="px-5">
                Free estimate
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Link to="/calculator">
              <Button variant="sun" size="sm" className="h-9 px-4 text-xs">
                Free estimate
              </Button>
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-[80] overflow-y-auto bg-brand-950 text-white lg:hidden"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-sun-500/20 blur-3xl" />
            <div className="relative page-shell flex h-[78px] items-center justify-between">
              <Logo light hideTextOnMobile />
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="relative page-shell mt-6 flex flex-col pb-10" aria-label="Mobile navigation">
              {links.map((link, index) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + index * 0.05 }}
                >
                  <Link
                    to={link.to}
                    className="flex items-center justify-between border-b border-white/10 py-5 font-display text-[32px] font-semibold tracking-tight"
                  >
                    {link.label}
                    <ArrowUpRight className="h-5 w-5 text-sun-400" />
                  </Link>
                </motion.div>
              ))}
              <div className="mt-8 grid gap-3">
                <Link to="/calculator">
                  <Button variant="sun" className="w-full" size="lg">
                    Get my free estimate
                  </Button>
                </Link>
                <Link to={user ? (user.role === "CUSTOMER" ? "/portal" : "/admin") : "/login"}>
                  <Button className="w-full" variant="outlineLight" size="lg">
                    {user ? "Open my dashboard" : "Sign in to your portal"}
                  </Button>
                </Link>
              </div>
              <p className="mt-8 text-xs leading-relaxed text-white/40">
                Lagos, Nigeria · Monday–Saturday, 8:00–18:00
              </p>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
