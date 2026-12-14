import { useId } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/**
 * Drizz Solar mark.
 * A rising sun with a power bolt — "solar power that stays on". No background
 * tile, so the mark sits cleanly on any surface.
 */
export function LogoMark({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const sun = `drizz-sun-${uid}`;

  return (
    <span className={cn("relative inline-flex h-12 w-12 shrink-0 items-center justify-center", className)}>
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={sun} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#FFE6A3" />
            <stop offset="0.45" stopColor="#FBB724" />
            <stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Sun rays */}
        <g stroke={`url(#${sun})`} strokeWidth="2.6" strokeLinecap="round" opacity="0.92">
          <path d="M32 12.6v3.5" />
          <path d="m46.7 18.3-2.5 2.5" />
          <path d="M52.4 33h-3.5" />
          <path d="m46.7 47.7-2.5-2.5" />
          <path d="M32 53.4V50" />
          <path d="m17.3 47.7 2.5-2.5" />
          <path d="M11.6 33h3.5" />
          <path d="m17.3 18.3 2.5 2.5" />
        </g>

        {/* Sun disc */}
        <circle cx="32" cy="33" r="13.5" fill={`url(#${sun})`} />
        <circle cx="32" cy="33" r="13.5" fill="none" stroke="#B46505" strokeOpacity="0.25" strokeWidth="1" />

        {/* Power bolt */}
        <path
          d="M35.2 22.2 26.3 34.4h4.9l-2 9.6 9.4-13.1h-5l1.6-8.7Z"
          fill="#063B34"
          stroke="#063B34"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  light = false,
  compact = false,
  hideTextOnMobile = false,
}: {
  light?: boolean;
  compact?: boolean;
  hideTextOnMobile?: boolean;
}) {
  return (
    <Link to="/" className="group inline-flex items-center gap-3" aria-label="Drizz Solar home">
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105" />
      {!compact ? (
        <span className={cn("flex-col leading-none", hideTextOnMobile ? "hidden sm:flex" : "flex")}>
          <span
            className={cn(
              "font-display text-[21px] font-semibold tracking-[-0.045em]",
              light ? "text-white" : "text-ink",
            )}
          >
            Drizz
            <span className={cn("ml-[0.28em] font-medium", light ? "text-sun-400" : "text-brand-600")}>
              Solar
            </span>
          </span>
          <span
            className={cn(
              "mt-2 flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.2em]",
              light ? "text-white/50" : "text-brand-700/75",
            )}
          >
            <span className="h-1 w-1 rounded-full bg-sun-500" />
            Light no go off
          </span>
        </span>
      ) : null}
    </Link>
  );
}
