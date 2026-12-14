import { useId } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Lightning glyph that stands in for a "z" — Drizz uses two, one per z. */
function FlashGlyph({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const flash = `drizz-flash-${uid}`;

  return (
    <svg viewBox="0 0 40 48" className={cn("shrink-0", className)} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={flash} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#FFDE8A" />
          <stop offset="0.45" stopColor="#FBB724" />
          <stop offset="1" stopColor="#FF6B35" />
        </linearGradient>
      </defs>
      <path
        d="M26 2 4 26h9l-4 20 27-24h-9l3-20Z"
        fill={`url(#${flash})`}
        stroke="#D98205"
        strokeOpacity="0.22"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className="group inline-flex w-fit flex-col leading-none"
      aria-label="Drizz Solar home"
    >
      <span className="flex items-baseline font-display text-[30px] font-bold tracking-[-0.055em]">
        <span className={light ? "text-white" : "text-ink"}>Dri</span>
        <FlashGlyph className="ml-[0.055em] h-[0.62em] w-auto transition-transform duration-300 group-hover:-rotate-6" />
        <FlashGlyph className="ml-[0.02em] h-[0.62em] w-auto transition-transform duration-300 group-hover:rotate-6" />
      </span>
      <span
        className={cn(
          "mt-[3px] flex w-full justify-between font-display text-[14px] font-semibold",
          light ? "text-sun-400" : "text-brand-600",
        )}
        aria-hidden="true"
      >
        {["S", "o", "l", "a", "r"].map((letter) => (
          <span key={letter}>{letter}</span>
        ))}
      </span>
    </Link>
  );
}
