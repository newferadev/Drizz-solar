import type { ReactNode } from "react";

export function DashboardPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow ? (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
            <span className="h-1 w-1 rounded-full bg-sun-500" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-[30px]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-xs leading-6 text-muted sm:text-[13px]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "light",
}: {
  label: string;
  value: ReactNode;
  note?: string;
  icon?: typeof import("lucide-react").Activity;
  tone?: "light" | "brand" | "sun";
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-soft ${
        tone === "brand"
          ? "border-brand-950 bg-brand-950 text-white"
          : tone === "sun"
            ? "border-sun-500/30 bg-gradient-to-br from-sun-50 to-white"
            : "border-line bg-white"
      }`}
    >
      {tone === "brand" ? (
        <span className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-sun-500/20 blur-2xl" />
      ) : null}
      <div className="relative flex items-start justify-between gap-3">
        <p className={`text-[9px] font-extrabold uppercase tracking-[0.14em] ${tone === "brand" ? "text-white/50" : "text-muted"}`}>{label}</p>
        {Icon ? (
          <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${tone === "brand" ? "bg-white/10 text-sun-400" : "bg-brand-50 text-brand-600"}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>
      <p className={`relative mt-2.5 font-display text-2xl font-semibold tracking-tight tabular ${tone === "brand" ? "text-white" : "text-ink"}`}>{value}</p>
      {note ? <p className={`relative mt-1 text-[10px] ${tone === "brand" ? "text-white/40" : "text-muted"}`}>{note}</p> : null}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
  noPadding = false,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_rgba(10,59,53,0.03)] ${className}`}>
      {title ? (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-[13px] font-semibold tracking-tight text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-[10px] text-muted">{description}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function DataRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-5 border-b border-line/70 py-2.5 text-xs last:border-0 last:pb-0">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right font-semibold text-ink">{value}</span>
    </div>
  );
}
