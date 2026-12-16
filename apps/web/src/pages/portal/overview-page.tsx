import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, BatteryCharging, CalendarDays, CreditCard, FileText, FolderKanban, LifeBuoy, MessageSquare, Sparkles } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, MetricCard, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { useAuthStore } from "@/stores/auth";
import { apiGet } from "@/lib/api";

interface Summary {
  counts: { enquiries: number; quotations: number; projects: number; openTickets: number };
  outstanding: number;
  projects: Array<{
    id: string;
    reference: string;
    title: string;
    status: string;
    progress: number;
    capacityKw: number | null;
    milestones: Array<{ id: string; name: string; status: string; completedAt: string | null }>;
  }>;
  recentPayments: Array<{ id: string; reference: string; amount: number; status: string; paidAt: string | null; purpose: string }>;
  notifications: Array<{ id: string; title: string; message: string; createdAt: string; readAt: string | null }>;
  unreadNotifications: number;
}

export function PortalOverviewPage() {
  const user = useAuthStore((state) => state.user);
  const query = useQuery({ queryKey: ["portal-summary"], queryFn: () => apiGet<Summary>("/customer/summary") });

  if (query.isLoading) {
    return (
      <div>
        <Skeleton className="h-32" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28" />)}</div>
        <Skeleton className="mt-5 h-72" />
      </div>
    );
  }
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const summary = query.data;
  const project = summary.projects[0];

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Your account"
        title={`Welcome back, ${user?.firstName ?? "there"}.`}
        description="Track your enquiry, installation and aftercare from one place."
        actions={<Link to="/portal/calculator"><Button size="sm">New calculation <Sparkles className="h-3.5 w-3.5" /></Button></Link>}
      />

      <div className="relative overflow-hidden rounded-2xl bg-brand-900 p-5 text-white sm:p-6">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-sun-500/20" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-sun-500">{project ? "Current installation" : "Your energy journey"}</p>
            <h2 className="mt-2 font-display text-xl font-medium tracking-tight sm:text-2xl">{project ? project.title : "Nothing in installation yet."}</h2>
            <p className="mt-1.5 max-w-xl text-[11px] leading-5 text-white/45">
              {project ? `${project.reference} · ${project.capacityKw ? `${project.capacityKw} kW · ` : ""}${project.status.replaceAll("_", " ").toLowerCase()}` : "Use the calculator or request a quotation and your records will appear here."}
            </p>
          </div>
          {project ? (
            <div className="shrink-0">
              <div className="mb-1.5 flex items-center justify-between gap-6 text-[9px] text-white/40"><span>Progress</span><span className="font-bold text-sun-500">{project.progress}%</span></div>
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-sun-500" style={{ width: `${project.progress}%` }} /></div>
              <Link to={`/portal/projects/${project.id}`} className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold text-white">Track installation <ArrowRight className="h-3 w-3" /></Link>
            </div>
          ) : (
            <Link to="/portal/calculator"><Button variant="sun" size="sm">Calculate my needs <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open balance" value={formatNaira(summary.outstanding)} note={summary.outstanding ? "Due on your invoices" : "Nothing due"} icon={CreditCard} tone={summary.outstanding ? "sun" : "light"} />
        <MetricCard label="Active installations" value={summary.counts.projects} note="Projects on record" icon={FolderKanban} />
        <MetricCard label="Quotations" value={summary.counts.quotations} note="Proposals received" icon={FileText} />
        <MetricCard label="Open support" value={summary.counts.openTickets} note="Tickets being handled" icon={LifeBuoy} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <SectionCard
          title="Installation milestones"
          description={project ? project.reference : "Your latest project will appear here"}
          action={project ? <Link to={`/portal/projects/${project.id}`} className="text-[10px] font-bold text-brand-700">View all</Link> : undefined}
        >
          {project ? (
            <div className="space-y-4">
              {project.milestones.map((milestone, index) => (
                <div key={milestone.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[8px] font-bold ${milestone.status === "COMPLETED" ? "border-brand-900 bg-brand-900 text-sun-500" : milestone.status === "IN_PROGRESS" ? "border-brand-900 bg-white text-brand-900" : "border-line bg-white text-muted"}`}>{index + 1}</span>
                    {index < project.milestones.length - 1 ? <span className={`mt-1 h-6 w-px ${milestone.status === "COMPLETED" ? "bg-brand-900/25" : "bg-line"}`} /> : null}
                  </div>
                  <div className="-mt-0.5 flex flex-1 items-start justify-between gap-3">
                    <div>
                      <p className={`text-xs font-semibold ${milestone.status === "PENDING" ? "text-muted" : "text-ink"}`}>{milestone.name}</p>
                      {milestone.completedAt ? <p className="mt-0.5 text-[9px] text-muted">{formatDate(milestone.completedAt)}</p> : null}
                    </div>
                    <StatusBadge status={milestone.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-muted">No installation on record yet.</div>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Quick actions">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "View quotations", to: "/portal/quotations", icon: FileText },
                { label: "Pay invoice", to: "/portal/invoices", icon: CreditCard },
                { label: "Get support", to: "/portal/support", icon: LifeBuoy },
                { label: "Request maintenance", to: "/portal/maintenance", icon: CalendarDays },
              ].map((action) => (
                <Link key={action.to} to={action.to} className="group flex flex-col gap-3 rounded-xl border border-line p-3 transition hover:border-brand-900/25 hover:bg-canvas">
                  <action.icon className="h-4 w-4 text-brand-700" />
                  <span className="flex items-center justify-between gap-1 text-[10px] font-bold">{action.label}<ArrowUpRight className="h-3 w-3 text-muted/40" /></span>
                </Link>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Recent notifications" action={<Link to="/portal/notifications" className="text-[10px] font-bold text-brand-700">View all</Link>}>
            {summary.notifications.length ? (
              <div className="space-y-3">
                {summary.notifications.slice(0, 3).map((notification) => (
                  <div key={notification.id} className="flex gap-2.5 border-b border-line pb-3 last:border-0 last:pb-0">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${notification.readAt ? "bg-line" : "bg-sun-500"}`} />
                    <div>
                      <p className="text-[11px] font-semibold">{notification.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-4 text-muted">{notification.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="py-4 text-center text-[10px] text-muted">No notifications yet.</p>}
          </SectionCard>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <SectionCard title="Recent payments" action={<Link to="/portal/payments" className="text-[10px] font-bold text-brand-700">History</Link>}>
          {summary.recentPayments.length ? (
            <div className="space-y-3">
              {summary.recentPayments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                  <div><p className="text-[11px] font-semibold">{payment.purpose.replaceAll("_", " ")}</p><p className="mt-0.5 text-[9px] text-muted">{payment.reference} · {formatDate(payment.paidAt)}</p></div>
                  <span className="text-xs font-bold tabular">{formatNaira(payment.amount)}</span>
                </div>
              ))}
            </div>
          ) : <p className="py-4 text-center text-[10px] text-muted">No payments yet.</p>}
        </SectionCard>
        <SectionCard title="Your system details">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-500/20 text-brand-900"><BatteryCharging className="h-4 w-4" /></span>
            <div>
              <p className="text-xs font-semibold">Equipment and warranty records</p>
              <p className="mt-1 text-[10px] leading-5 text-muted">After we hand over your system, your inverter, battery, panel and serial numbers are saved in your account. Warranty cover follows the maker's terms.</p>
              <Link to="/portal/warranties" className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-brand-800">View warranties <ArrowRight className="h-3 w-3" /></Link>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
