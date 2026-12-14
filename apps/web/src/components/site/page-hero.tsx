import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  breadcrumb,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  children?: React.ReactNode;
  breadcrumb?: Array<{ label: string; to?: string }>;
}) {
  const reduced = useReducedMotion();
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 mesh-warm opacity-80" />
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.25]" />
      <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 animate-blob rounded-full bg-sun-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 animate-blob rounded-full bg-brand-500/15 blur-3xl [animation-delay:-6s]" />

      <div className="page-shell relative pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
        {breadcrumb ? (
          <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted">
            {breadcrumb.map((item, index) => (
              <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 ? <ChevronRight className="h-3 w-3 text-muted/40" /> : null}
                {item.to ? (
                  <Link to={item.to} className="transition hover:text-brand-700">{item.label}</Link>
                ) : (
                  <span className="text-brand-800">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : null}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-white/80 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-800 shadow-soft backdrop-blur">
            <Sparkles className="h-3 w-3 text-sun-500" />
            {eyebrow}
          </div>
          <h1 className="display-lg text-balance">{title}</h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-7 text-muted sm:text-[17px] sm:leading-8">{description}</p>
          {children ? <div className="mt-8">{children}</div> : null}
        </motion.div>
      </div>
    </section>
  );
}

export function CtaBand({
  title = "Start with a free check.",
  description = "Tell us what you want to power. We will show you a sensible size and a price range. No pressure.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="page-shell py-16 sm:py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-950 px-6 py-14 text-white sm:px-10 sm:py-16 lg:px-16">
          <div className="pointer-events-none absolute inset-0 mesh-warm opacity-40" />
          <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 animate-blob rounded-full bg-sun-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/3 h-64 w-64 rounded-full bg-flare-500/20 blur-3xl" />
          <div className="pointer-events-none absolute right-8 top-8 hidden h-40 w-40 animate-spin-slow rounded-full border border-dashed border-sun-500/30 sm:block" />

          <div className="relative grid gap-8 lg:grid-cols-[1.4fr_auto] lg:items-end">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-sun-500/30 bg-sun-500/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-sun-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-sun-400" /> Next step
              </p>
              <h2 className="display-md max-w-2xl text-balance text-white">{title}</h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-white/55">{description}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/calculator">
                <Button variant="sun" size="lg" className="w-full sm:w-auto">
                  Get my free estimate <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="outlineLight" size="lg" className="w-full sm:w-auto">
                  Talk to us
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
