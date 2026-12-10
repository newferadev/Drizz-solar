import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "group/btn relative inline-flex select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full text-sm font-bold transition-[background,color,border-color,transform,box-shadow] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary: "bg-brand-500 text-white shadow-teal hover:bg-brand-600 hover:shadow-[0_22px_50px_-22px_rgba(10,124,110,0.75)]",
        sun: "bg-sun-rise text-brand-950 shadow-glow hover:brightness-105",
        flare: "bg-flare-500 text-white shadow-[0_20px_50px_-24px_rgba(255,107,53,0.8)] hover:bg-flare-600",
        secondary: "border border-line bg-white/80 text-ink hover:border-brand-500/40 hover:bg-white hover:text-brand-800",
        outlineLight: "border border-white/25 bg-white/5 text-white hover:border-white/60 hover:bg-white/10",
        white: "bg-white text-brand-900 hover:bg-brand-50",
        ghost: "text-ink hover:bg-brand-500/10 hover:text-brand-800",
        danger: "bg-red-600 text-white hover:bg-red-700",
        link: "h-auto rounded-none p-0 text-brand-700 underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        md: "h-11 px-5",
        lg: "h-[52px] px-7 text-[15px]",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {(variant === "primary" || variant === "sun" || variant === "flare") && !loading ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-white/25 opacity-0 blur-md transition group-hover/btn:animate-shine group-hover/btn:opacity-100"
        />
      ) : null}
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : null}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  ),
);
Button.displayName = "Button";
