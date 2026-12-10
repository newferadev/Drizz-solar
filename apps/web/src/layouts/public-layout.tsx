import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { SiteFooter, WhatsAppFloat } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { ScrollProgress } from "@/components/motion/reveal";
import { applyPageMeta } from "@/lib/seo";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    applyPageMeta(pathname);
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  const location = useLocation();
  const reduced = useReducedMotion();
  return (
    <div className="min-h-screen bg-paper">
      <ScrollToTop />
      <ScrollProgress />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-brand-950 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <motion.main
        id="main"
        key={location.pathname}
        initial={reduced ? undefined : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Outlet />
      </motion.main>
      <SiteFooter />
      <WhatsAppFloat />
    </div>
  );
}
