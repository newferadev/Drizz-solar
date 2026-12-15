import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { formatDate } from "@solar/shared";
import { DashboardPageHeader, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Pagination, usePagination } from "@/components/ui/list-controls";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { apiErrorMessage, apiGet, apiPost } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Review {
  id: string;
  rating: number;
  title: string;
  content: string;
  status: string;
  createdAt: string;
  project: { title: string; reference: string } | null;
}

interface ProjectOption {
  id: string;
  title: string;
  reference: string;
}

export function PortalReviewsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ rating: 5, title: "", content: "", projectId: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reviews = useQuery({ queryKey: ["portal-reviews"], queryFn: () => apiGet<Review[]>("/customer/reviews") });
  const projects = useQuery({ queryKey: ["portal-projects"], queryFn: () => apiGet<ProjectOption[]>("/customer/projects") });
  const pager = usePagination(reviews.data, 6);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiPost("/customer/reviews", {
        rating: form.rating,
        title: form.title,
        content: form.content,
        projectId: form.projectId || null,
      });
      toast.success("Thank you. Your review was sent. Our team will check it before it appears on the website.");
      setForm({ rating: 5, title: "", content: "", projectId: "" });
      queryClient.invalidateQueries({ queryKey: ["portal-reviews"] });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Your voice"
        title="Reviews"
        description="Tell other people about your experience with Drizz Solar. We check every review before we show it on the website."
      />

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionCard title="Write a review">
          <form onSubmit={submit} className="space-y-3">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold">Your rating</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm({ ...form, rating: value })}
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                    aria-pressed={form.rating >= value}
                    className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-canvas"
                  >
                    <Star className={cn("h-5 w-5", value <= form.rating ? "fill-sun-500 text-sun-500" : "text-muted/40")} />
                  </button>
                ))}
                <span className="ml-2 text-[11px] font-bold">{form.rating} / 5</span>
              </div>
            </div>
            <Field label="Related installation (optional)" htmlFor="review-project">
              <Select id="review-project" value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
                <option value="">Not linked</option>
                {projects.data?.map((project) => <option key={project.id} value={project.id}>{project.reference} · {project.title}</option>)}
              </Select>
            </Field>
            <Field label="Short title" htmlFor="review-title">
              <Input id="review-title" required minLength={2} maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. My lights stay on all night" />
            </Field>
            <Field label="Your review" htmlFor="review-content" hint="Say what you liked, how the team worked and how your system is doing now.">
              <Textarea id="review-content" required minLength={10} maxLength={2000} rows={5} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Tell us about your experience…" />
            </Field>
            {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p> : null}
            <Button type="submit" loading={saving} className="w-full"><Star className="h-3.5 w-3.5" /> Send review</Button>
          </form>
        </SectionCard>

        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Your reviews</h2>
          {reviews.isLoading ? <Skeleton className="h-64" /> : reviews.isError ? <ErrorState onRetry={() => reviews.refetch()} /> : !reviews.data?.length ? (
            <EmptyState title="No reviews yet" description="Your reviews will appear here after you send them. Approved reviews also show on the website." icon={Star} />
          ) : (
            <>
              <div className="space-y-3">
                {pager.pageItems.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold text-sun-600">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
                        <h3 className="mt-1.5 text-xs font-semibold">{review.title}</h3>
                      </div>
                      <StatusBadge status={review.status} />
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-muted">{review.content}</p>
                    <p className="mt-2 text-[9px] text-muted">
                      {formatDate(review.createdAt)}
                      {review.project ? ` · ${review.project.title}` : ""}
                      {review.status === "PENDING" ? " · Waiting for our team to check" : review.status === "APPROVED" ? " · Shown on the website" : review.status === "REJECTED" ? " · Not shown on the website" : ""}
                    </p>
                  </div>
                ))}
              </div>
              <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
