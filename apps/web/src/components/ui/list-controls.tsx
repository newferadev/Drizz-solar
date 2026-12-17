import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "list" | "grid";

/** Save the list/grid choice per page in the browser. */
export function useViewMode(key: string, initial: ViewMode = "grid") {
  const storageKey = `drizz-view-${key}`;
  const [mode, setMode] = useState<ViewMode>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved === "list" || saved === "grid" ? saved : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, mode);
    } catch {
      // Ignore storage errors (private mode, blocked cookies).
    }
  }, [storageKey, mode]);
  return [mode, setMode] as const;
}

/** Client-side pagination for a loaded list. */
export function usePagination<T>(items: T[] | undefined, pageSize = 9) {
  const [page, setPage] = useState(1);
  const total = items?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const pageItems = useMemo(
    () => (items ?? []).slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );
  return { page, setPage, totalPages, total, pageItems, pageSize };
}

function pageNumbers(page: number, totalPages: number): Array<number | "…"> {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages: Array<number | "…"> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) pages.push("…");
  for (let value = start; value <= end; value += 1) pages.push(value);
  if (end < totalPages - 1) pages.push("…");
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  className,
  alwaysShowControls = false,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
  alwaysShowControls?: boolean;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className={cn("mt-4 flex flex-wrap items-center justify-between gap-3", className)}>
      <p className="text-[10px] text-muted">
        Showing {from}–{to} of {total}
      </p>
      {totalPages > 1 || alwaysShowControls ? (
        <nav className="flex items-center gap-1" aria-label="Pages">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:text-brand-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          {pageNumbers(page, totalPages).map((value, index) =>
            value === "…" ? (
              <span key={`gap-${index}`} className="px-1 text-[10px] text-muted">
                …
              </span>
            ) : (
              <button
                key={value}
                type="button"
                onClick={() => onPageChange(value)}
                aria-current={value === page ? "page" : undefined}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-[10px] font-bold transition",
                  value === page
                    ? "border-brand-900 bg-brand-900 text-white"
                    : "border-line bg-white text-muted hover:text-brand-800",
                )}
              >
                {value}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:text-brand-800 disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      ) : null}
    </div>
  );
}

export function ViewToggle({
  mode,
  onChange,
  className,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex shrink-0 items-center rounded-full border border-line bg-white p-1", className)} role="group" aria-label="Change layout">
      <button
        type="button"
        onClick={() => onChange("list")}
        aria-pressed={mode === "list"}
        title="List view"
        className={cn(
          "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[10px] font-bold transition",
          mode === "list" ? "bg-brand-900 text-white" : "text-muted hover:text-brand-800",
        )}
      >
        <List className="h-3.5 w-3.5" /> List
      </button>
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-pressed={mode === "grid"}
        title="Grid view"
        className={cn(
          "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[10px] font-bold transition",
          mode === "grid" ? "bg-brand-900 text-white" : "text-muted hover:text-brand-800",
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" /> Grid
      </button>
    </div>
  );
}
