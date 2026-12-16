import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Sun, Zap } from "lucide-react";
import { EmeraldHorizonBackground } from "@designcodeio/threeui/components/EmeraldHorizonBackground";
import { OrbitalSphereBackground } from "@designcodeio/threeui/components/OrbitalSphereBackground";
import { TypographyVortexCanvas } from "@designcodeio/threeui/components/TypographyVortexCanvas";
import { LumenCta } from "@designcodeio/threeui/components/LumenCta";
import { cn } from "@/lib/utils";

/** Dark WebGL wave shader used behind dark sections. */
export function ShaderBackdrop({
  className,
  speed = 0.55,
  hue = -8,
  fade = "dark",
}: {
  className?: string;
  speed?: number;
  hue?: number;
  fade?: "dark" | "soft" | "none";
}) {
  const reduced = useReducedMotion();
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <EmeraldHorizonBackground
        className="h-full w-full"
        speed={reduced ? 0 : speed}
        waveScale={1.25}
        variation={0.85}
        glow={1.15}
        vignette={1.1}
        hue={hue}
      />
      {fade === "dark" ? (
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_15%_10%,rgba(5,38,34,0.35),rgba(5,38,34,0.82)_62%,#052622_100%)]" />
      ) : fade === "soft" ? (
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/85 via-brand-950/45 to-brand-950/70" />
      ) : null}
    </div>
  );
}

/** ThreeUI 3D particle sphere. Needs a sized, dark parent. */
export function SolarOrb({
  className,
  hue = -18,
}: {
  className?: string;
  hue?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <OrbitalSphereBackground
      className={className}
      speed={reduced ? 0 : 0.45}
      particleSize={0.022}
      particleOpacity={0.95}
      orbitOpacity={0.45}
      haloOpacity={0.55}
      scale={1.08}
      hue={hue}
    />
  );
}

/** ThreeUI shader-lit button that navigates with the router. */
export function EstimateCta({
  to = "/calculator",
  label = "Get my free estimate",
  className,
}: {
  to?: string;
  label?: string;
  className?: string;
}) {
  const navigate = useNavigate();
  return (
    <LumenCta
      className={cn("solar-lumen-cta", className)}
      mode="dark"
      label={label}
      ring
      onClick={() => navigate(to)}
    />
  );
}

/** ThreeUI interactive typography vortex, set to a Drizz phrase. */
export function PhraseVortex({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <TypographyVortexCanvas
      className={className}
      mode="dark"
      phrase="LIGHT THAT STAYS ON / SOLAR • INVERTER • BATTERY / "
      speed={reduced ? 0 : 0.8}
      ringGrowth={1.18}
      particleAmount={0.85}
    />
  );
}

/**
 * Picture switch. A generator photo sits on the left and an inverter photo
 * sits on the right. The switch image sits in the middle and turns to show
 * which side is on. Tap the switch, or tap a photo, to change side.
 */
export function SolarViewToggle({
  checked,
  onChange,
  onLabel = "Inverter + battery",
  offLabel = "Fuel generator",
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  onLabel?: string;
  offLabel?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-center gap-3 sm:gap-6 md:justify-start">
        {/* Left: generator */}
        <button
          type="button"
          aria-pressed={!checked}
          onClick={() => onChange(false)}
          className={cn(
            "group flex w-[104px] shrink-0 flex-col items-center rounded-2xl border-2 bg-white p-1.5 text-center transition-all duration-300 sm:w-[132px] sm:p-2.5",
            !checked
              ? "border-flare-500 shadow-lift"
              : "border-line opacity-60 hover:opacity-100",
          )}
        >
          <span className="flex h-14 w-full items-center justify-center sm:h-24">
            <img
              src="/images/switch-generator.webp"
              alt="A red and black fuel generator"
              className={cn(
                "max-h-full w-auto max-w-full object-contain transition duration-500",
                checked && "grayscale",
              )}
            />
          </span>
          <span
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-center text-[9px] font-bold leading-tight transition-colors sm:px-2 sm:text-[11px]",
              !checked ? "bg-flare-500 text-white" : "bg-flare-500/10 text-flare-600",
            )}
          >
            <Zap className="h-2.5 w-2.5" /> {offLabel}
          </span>
        </button>

        {/* Middle: the switch image */}
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={
            checked
              ? `Switch is on ${onLabel}. Tap to choose ${offLabel}.`
              : `Switch is on ${offLabel}. Tap to choose ${onLabel}.`
          }
          onClick={() => onChange(!checked)}
          className="relative block w-[40px] shrink-0 cursor-pointer rounded-full outline-offset-4 transition-transform active:scale-95 sm:w-[56px]"
          style={{ perspective: "700px" }}
        >
          <motion.img
            src="/images/switch-toggle.webp"
            alt=""
            draggable={false}
            className="w-full select-none drop-shadow-[0_14px_22px_rgba(5,38,34,0.22)]"
            animate={{ rotateY: checked ? 0 : 180 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 20 }}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -bottom-1 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-[0.08em] shadow-soft transition-colors sm:block",
              checked ? "bg-brand-600 text-white" : "bg-flare-500 text-white",
            )}
          >
            Switch
          </span>
        </button>

        {/* Right: inverter */}
        <button
          type="button"
          aria-pressed={checked}
          onClick={() => onChange(true)}
          className={cn(
            "group flex w-[104px] shrink-0 flex-col items-center rounded-2xl border-2 bg-white p-1.5 text-center transition-all duration-300 sm:w-[132px] sm:p-2.5",
            checked
              ? "border-brand-500 shadow-lift"
              : "border-line opacity-60 hover:opacity-100",
          )}
        >
          <span className="flex h-14 w-full items-center justify-center sm:h-24">
            <img
              src="/images/switch-inverter.png"
              alt="A white wall inverter with cables below"
              className={cn(
                "max-h-full w-auto max-w-full object-contain transition duration-500",
                !checked && "grayscale",
              )}
            />
          </span>
          <span
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-center text-[9px] font-bold leading-tight transition-colors sm:px-2 sm:text-[11px]",
              checked ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700",
            )}
          >
            <Sun className="h-2.5 w-2.5" /> {onLabel}
          </span>
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-muted md:text-left">
        Tap the switch, or tap a picture, to compare the two.
      </p>
    </div>
  );
}

/** Small decorative link chip used on dark cards. */
export function DarkChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/70 backdrop-blur",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A small glass arrow link used inside dark panels. */
export function GlassLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex h-[52px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-6 text-sm font-bold text-white backdrop-blur transition hover:border-white/60 hover:bg-white/10",
        className,
      )}
    >
      {children}
      <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}
