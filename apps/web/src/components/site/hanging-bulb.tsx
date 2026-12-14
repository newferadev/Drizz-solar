import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Decorative pendant bulb. The cable starts at the top edge of its container so,
 * placed at the top of the hero, it appears to hang from under the navbar.
 */
export function HangingBulb({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const glass = `bulb-glass-${uid}`;
  const glow = `bulb-glow-${uid}`;
  const reduced = useReducedMotion();

  return (
    <div className={cn("pointer-events-none select-none", className)} aria-hidden="true">
      <motion.svg
        viewBox="0 0 120 214"
        className="h-auto w-full overflow-visible"
        style={{ transformOrigin: "top center" }}
        initial={{ rotate: 0 }}
        animate={reduced ? { rotate: 0 } : { rotate: [-2.2, 2.2, -2.2] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <defs>
          <linearGradient id={glass} x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0" stopColor="#FFF7DD" />
            <stop offset="0.42" stopColor="#FFD15C" />
            <stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
          <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FBB724" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="#F59E0B" stopOpacity="0.16" />
            <stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm glow */}
        <circle cx="60" cy="166" r="60" fill={`url(#${glow})`} />

        {/* Cable from the top edge */}
        <path
          d="M60 0 C60 28 58 66 60 104"
          fill="none"
          stroke="#0A3B35"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M60 0 C60 28 58 66 60 104"
          fill="none"
          stroke="#2E8B7C"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Socket */}
        <rect x="54" y="102" width="12" height="8" rx="2.5" fill="#0A3B35" />
        <rect x="48" y="109" width="24" height="19" rx="4.5" fill="#0A3B35" />
        <g stroke="#2E8B7C" strokeWidth="1.1" opacity="0.55">
          <path d="M51 115h18" />
          <path d="M51 119h18" />
          <path d="M51 123h18" />
        </g>

        {/* Glass */}
        <path
          d="M50 126 C36 139 33 158 39 173 C45 189 55 197 60 197 C65 197 75 189 81 173 C87 158 84 139 70 126 Z"
          fill={`url(#${glass})`}
          stroke="#E08A00"
          strokeOpacity="0.25"
          strokeWidth="1"
        />

        {/* Filament */}
        <g fill="none" strokeLinecap="round">
          <path d="M56 128 V140" stroke="#B46505" strokeWidth="1.5" opacity="0.8" />
          <path d="M64 128 V140" stroke="#B46505" strokeWidth="1.5" opacity="0.8" />
          <path d="M50 156 C54 145 66 145 70 156" stroke="#B46505" strokeWidth="1.7" />
          <path d="M50 156 C54 145 66 145 70 156" stroke="#FFF2C4" strokeWidth="0.7" />
          <path d="M56 140 C54 150 50 151 50 156" stroke="#B46505" strokeWidth="1.4" opacity="0.8" />
          <path d="M64 140 C66 150 70 151 70 156" stroke="#B46505" strokeWidth="1.4" opacity="0.8" />
        </g>

        {/* Glass highlight */}
        <ellipse cx="52" cy="152" rx="5.5" ry="11" transform="rotate(-18 52 152)" fill="#FFFFFF" opacity="0.5" />
        <circle cx="60" cy="170" r="15" fill="#FFF3CE" opacity="0.28" />
      </motion.svg>
    </div>
  );
}
