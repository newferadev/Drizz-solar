import { AlertCircle, ArrowRight, Inbox, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("relative overflow-hidden rounded-xl bg-brand-900/[0.06]", className)} />;
}

export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  icon: Icon = Inbox,
  className,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  icon?: typeof Inbox;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-3xl border border-dashed border-brand-900/15 bg-canvas px-6 py-16 text-center", className)}>
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-white text-brand-700">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {actionLabel && actionTo ? (
        <Link to={actionTo} className="mt-6">
          <Button variant="primary" size="sm">
            {actionLabel} <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="primary" size="sm" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "We could not load this",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        <div>
          <p className="text-sm font-bold text-red-800">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-red-700">{description ?? "Please check your connection and try again."}</p>
          {onRetry ? (
            <Button size="sm" variant="secondary" className="mt-3 border-red-200 bg-white text-red-700" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
