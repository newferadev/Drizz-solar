import { Link } from "react-router-dom";
import { ChevronRight, Sun } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { EstimateCta } from "@/components/threeui/solar-kit";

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
  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-sun-100/50 via-paper to-paper">
      <div className="page-shell relative pb-14 pt-10 sm:pb-16 sm:pt-12">
        {breadcrumb ? (
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted">
            {breadcrumb.map((item, index) => (
              <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 ? <ChevronRight className="h-3 w-3 text-muted/50" /> : null}
                {item.to ? (
                  <Link to={item.to} className="transition hover:text-brand-700">{item.label}</Link>
                ) : (
                  <span className="text-ink">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : null}
        <div className="max-w-3xl">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-white px-3.5 py-1.5 text-xs font-bold text-brand-700 shadow-soft">
            <Sun className="h-3.5 w-3.5 text-sun-500" />
            {eyebrow}
          </span>
          <h1 className="display-lg text-balance text-ink">{title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-ink/70 sm:text-lg">{description}</p>
          {children ? <div className="mt-7">{children}</div> : null}
        </div>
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
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-950 px-6 py-12 text-white sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-sun-500/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.4fr_auto] lg:items-center">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-sun-500/30 bg-sun-500/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-sun-400">
                Next step
              </p>
              <h2 className="display-md max-w-2xl text-balance text-white">{title}</h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/70">{description}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <EstimateCta />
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
