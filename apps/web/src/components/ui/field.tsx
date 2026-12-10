import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-2xl border border-line bg-white text-sm text-ink outline-none transition placeholder:text-muted/55 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-paper disabled:opacity-60";

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label ref={ref} className={cn("mb-2 block text-[13px] font-semibold text-ink", className)} {...props} />
  ),
);
Label.displayName = "Label";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn("h-11 px-3.5", control, className)} {...props} />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn("min-h-28 resize-y px-3.5 py-3 leading-relaxed", control, className)} {...props} />
  ),
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn("h-11 appearance-none px-3.5", control, className)} {...props}>
      {children}
    </select>
  ),
);
Select.displayName = "Select";

export const FieldError = ({ children }: { children?: React.ReactNode }) =>
  children ? <p className="mt-1.5 text-xs font-medium text-red-600">{children}</p> : null;

export const FieldHint = ({ children }: { children?: React.ReactNode }) =>
  children ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{children}</p> : null;

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
      {!error ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
}
