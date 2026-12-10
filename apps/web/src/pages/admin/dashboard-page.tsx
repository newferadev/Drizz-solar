import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, ArrowUpRight, CalendarCheck, CircleDollarSign, ClipboardList, CreditCard, FileText, FolderKanban, Plus, UsersRound } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, MetricCard, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { apiGet } from "@/lib/api";
import { cn } from "@/lib/utils";

interface DashboardData {
  metrics: {
    totalEnquiries: number; newEnquiries: number; activeCustomers: number; activeProjects: number; completedProjects: number;
    pendingQuotations: number; outstanding: number; revenue: number; monthRevenue: number; paidInvoices: number;
  };
  revenueSeries: Array<{ month: string; revenue: number }>;
  enquiryStatus: Array<{ status: string; count: number }>;
  projectStatus: Array<{ status: string; count: number }>;
  upcomingInspections: Array<{ id: string; reference: string; scheduledDate: string | null; timeSlot: string; city: string; address: string; status: string; customer: { firstName: string; lastName: string; phone: string } | null }>;
  recentAudit: Array<{ id: string; action: string; entity: string; createdAt: string; actor: { firstName: string; lastName: string } | null }>;
  recentEnquiries: Array<{ id: string; reference: string; name: string; city: string; status: string; priority: string; createdAt: string }>;
  recentPayments: Array<{ id: string; reference: string; amount: number; purpose: string; paidAt: string | null; customer: { firstName: string; lastName: string } }>;
}

const monthLabel = (value: string) => {
  const [year, month] = value.split("-");
  return new Date(Number(year), Number(month) - 1, 1).toLocaleString("en-NG", { month: "short" });
};

const pieColors = ["#0C3B2E", "#5B9670", "#C7F45B", "#E3E1D8", "#8BB99B", "#151A16", "#A9D83B"];

export function AdminDashboardPage() {
  const query = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => apiGet<DashboardData>("/admin/dashboard") });

  if (query.isLoading) return <div><Skeleton className="h-24" /><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28" />)}</div><div className="mt-3 grid gap-4 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div></div>;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const data = query.data;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Business overview"
        title="Good day. Here is the business."
        description="Sales, delivery and cash position in one view."
        actions={<><Link to="/admin/quotations/new"><Button variant="secondary" size="sm"><FileText className="h-3.5 w-3.5" /> New quotation</Button></Link><Link to="/admin/enquiries"><Button size="sm"><ClipboardList className="h-3.5 w-3.5" /> Enquiries</Button></Link></>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Revenue this month" value={formatNaira(data.metrics.monthRevenue)} note={`${formatNaira(data.metrics.revenue)} recorded in 6 months`} icon={CircleDollarSign} tone="brand" />
        <MetricCard label="New enquiries" value={data.metrics.newEnquiries} note={`${data.metrics.totalEnquiries} total`} icon={ClipboardList} tone={data.metrics.newEnquiries ? "sun" : "light"} />
        <MetricCard label="Outstanding" value={formatNaira(data.metrics.outstanding)} note="Open invoice balances" icon={CreditCard} />
        <MetricCard label="Active installations" value={data.metrics.activeProjects} note={`${data.metrics.completedProjects} completed`} icon={FolderKanban} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active customers" value={data.metrics.activeCustomers} note="Customer accounts" icon={UsersRound} />
        <MetricCard label="Pending quotations" value={data.metrics.pendingQuotations} note="Draft or sent" icon={FileText} />
        <MetricCard label="Upcoming inspections" value={data.upcomingInspections.length} note="Next five shown below" icon={CalendarCheck} />
        <MetricCard label="Paid invoices" value={data.metrics.paidInvoices} note="Fully settled" icon={CreditCard} />
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <SectionCard title="Verified revenue" description="Successful payments over the last six months">
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0C3B2E" stopOpacity={0.2} /><stop offset="100%" stopColor="#0C3B2E" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#E3E1D8" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(value) => formatNaira(Number(value), true)} tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} width={62} />
                <Tooltip formatter={(value) => [formatNaira(Number(value)), "Revenue"]} labelFormatter={monthLabel} contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: "#E3E1D8" }} />
                <Area type="monotone" dataKey="revenue" stroke="#0C3B2E" strokeWidth={2} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Project status" description="Current delivery mix">
          {data.projectStatus.length ? (
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_1fr] lg:grid-cols-1">
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={data.projectStatus} dataKey="count" nameKey="status" innerRadius={45} outerRadius={70} paddingAngle={3} strokeWidth={0}>{data.projectStatus.map((entry, index) => <Cell key={entry.status} fill={pieColors[index % pieColors.length]} />)}</Pie><Tooltip formatter={(value) => [value, "Projects"]} contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: "#E3E1D8" }} /></PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {data.projectStatus.map((item, index) => (
                  <div key={item.status} className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="flex items-center gap-1.5 text-muted"><span className="h-2 w-2 rounded-sm" style={{ background: pieColors[index % pieColors.length] }} />{item.status.replaceAll("_", " ").toLowerCase()}</span>
                    <span className="font-bold tabular">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="py-12 text-center text-[10px] text-muted">No projects yet.</p>}
        </SectionCard>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Recent enquiries" action={<Link to="/admin/enquiries" className="text-[10px] font-bold text-brand-700">View all</Link>} noPadding>
          {data.recentEnquiries.length ? (
            <div className="divide-y divide-line">
              {data.recentEnquiries.map((enquiry) => (
                <Link key={enquiry.id} to={`/admin/enquiries/${enquiry.id}`} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-canvas">
                  <div><p className="text-[11px] font-semibold">{enquiry.name} <span className="ml-1 font-normal text-muted">· {enquiry.city}</span></p><p className="mt-0.5 text-[9px] text-muted">{enquiry.reference} · {formatDate(enquiry.createdAt)}</p></div>
                  <div className="flex items-center gap-2"><StatusBadge status={enquiry.status} /><ArrowUpRight className="h-3.5 w-3.5 text-muted/40" /></div>
                </Link>
              ))}
            </div>
          ) : <p className="px-5 py-12 text-center text-[10px] text-muted">No enquiries yet.</p>}
        </SectionCard>

        <SectionCard title="Upcoming inspections" action={<Link to="/admin/inspections" className="text-[10px] font-bold text-brand-700">Calendar</Link>}>
          {data.upcomingInspections.length ? (
            <div className="space-y-3">
              {data.upcomingInspections.map((inspection) => (
                <div key={inspection.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2"><p className="text-[11px] font-semibold">{inspection.customer ? `${inspection.customer.firstName} ${inspection.customer.lastName}` : inspection.reference}</p><StatusBadge status={inspection.status} /></div>
                  <p className="mt-1 text-[9px] text-muted">{inspection.scheduledDate ? formatDate(inspection.scheduledDate) : "Date pending"} · {inspection.timeSlot}</p>
                  <p className="mt-0.5 text-[9px] text-muted">{inspection.address}, {inspection.city}</p>
                </div>
              ))}
            </div>
          ) : <p className="py-10 text-center text-[10px] text-muted">No upcoming inspections.</p>}
        </SectionCard>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionCard title="Enquiry pipeline" description="Where sales attention is needed">
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.enquiryStatus} layout="vertical" margin={{ left: 5, right: 10, top: 5, bottom: 5 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="status" tickFormatter={(value) => String(value).replaceAll("_", " ").toLowerCase()} tick={{ fontSize: 8, fill: "#7A817B" }} axisLine={false} tickLine={false} width={94} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: "#E3E1D8" }} />
                <Bar dataKey="count" fill="#0C3B2E" radius={[0, 4, 4, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
        <SectionCard title="Recent activity" noPadding>
          {data.recentAudit.length ? <div className="divide-y divide-line">{data.recentAudit.slice(0, 6).map((log) => <div key={log.id} className="flex items-center justify-between gap-3 px-5 py-2.5"><p className="text-[10px]"><span className="font-semibold">{log.actor ? `${log.actor.firstName} ${log.actor.lastName}` : "System"}</span> <span className="text-muted">{log.action.replaceAll(".", " · ")}</span></p><span className="shrink-0 text-[8px] text-muted">{formatDate(log.createdAt)}</span></div>)}</div> : <p className="px-5 py-10 text-center text-[10px] text-muted">No activity recorded yet.</p>}
        </SectionCard>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {[
          { to: "/admin/quotations/new", label: "Build a quotation", icon: FileText },
          { to: "/admin/projects", label: "Update a project", icon: FolderKanban },
          { to: "/admin/payments", label: "Review payments", icon: CreditCard },
        ].map((action) => (
          <Link key={action.to} to={action.to} className={cn("group flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-[11px] font-semibold transition hover:border-brand-900/25")}>
            <span className="flex items-center gap-2"><action.icon className="h-4 w-4 text-brand-700" />{action.label}</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  );
}
