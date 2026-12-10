import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-500 shadow-teal", className)}
      aria-hidden="true"
    >
      <span className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/25 to-transparent" />
      <svg viewBox="0 0 24 24" className="relative h-5 w-5">
        <circle cx="12" cy="12" r="8" fill="#F59E0B" />
        <path d="M13 5.5 8.5 13h3l-.7 5.5L16 11h-3.2l.2-5.5Z" fill="#052622" />
      </svg>
    </span>
  );
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="Drizz Solar home">
      <LogoMark className="transition-transform duration-300 group-hover:rotate-6" />
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className={cn("font-display text-[18px] font-semibold tracking-[-0.045em]", light ? "text-white" : "text-ink")}>
            Drizz Solar
          </span>
          <span className={cn("mt-1 text-[8px] font-extrabold uppercase tracking-[0.22em]", light ? "text-sun-400" : "text-brand-600")}>
            Light no go off
          </span>
        </span>
      ) : null}
    </Link>
  );
}
