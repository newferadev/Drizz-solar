import { cn, statusLabel, statusTone } from "@/lib/utils";

const tones = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-sun-50 text-sun-800 border-sun-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  neutral: "bg-paper text-muted border-line",
  brand: "bg-brand-950 text-white border-brand-950",
  sun: "bg-sun-500/15 text-sun-800 border-sun-500/40",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status?: string | null }) {
  const tone = statusTone(status) as keyof typeof tones;
  return <Badge tone={tone}>{statusLabel(status)}</Badge>;
}
