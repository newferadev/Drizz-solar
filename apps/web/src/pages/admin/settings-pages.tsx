import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bell, Download, Mail, Save, Settings } from "lucide-react";
import { formatDate, formatDateTime, formatNaira } from "@solar/shared";
import { DashboardPageHeader, MetricCard, SectionCard } from "@/components/dashboard/page-header";
import { PushToggle } from "@/components/notifications/push-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, usePagination } from "@/components/ui/list-controls";
import { apiGet, apiPut, apiErrorMessage, apiPatch, apiPost } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface BusinessSettings { name: string; email: string; phone: string; whatsapp: string; address: string; hours: string; serviceArea: string }
interface EmailLog { id: string; to: string; template: string; subject: string; status: string; sentAt: string }

export function AdminSettingsPage() {
  const user = useAuthStore((state) => state.user);
  const query = useQuery({ queryKey: ["admin-business"], queryFn: () => apiGet<BusinessSettings>("/admin/settings/business") });
  const logs = useQuery({ queryKey: ["admin-email-log"], queryFn: () => apiGet<EmailLog[]>("/admin/settings/email-log") });
  const logPager = usePagination(logs.data, 10);
  const [form, setForm] = useState<BusinessSettings>({ name: "", email: "", phone: "", whatsapp: "", address: "", hours: "", serviceArea: "" });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.data && !loaded) {
      setForm({ name: query.data.name ?? "", email: query.data.email ?? "", phone: query.data.phone ?? "", whatsapp: query.data.whatsapp ?? "", address: query.data.address ?? "", hours: query.data.hours ?? "", serviceArea: query.data.serviceArea ?? "" });
      setLoaded(true);
    }
  }, [query.data, loaded]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPut("/admin/settings/business", form); toast.success("Business settings saved."); query.refetch(); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <div>
      <DashboardPageHeader eyebrow="Business" title="Settings" description="Contact details shown on the public website and the sender name used in customer emails." />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Business information">
          {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : (
            <form onSubmit={save} className="space-y-3">
              {user?.role !== "ADMIN" ? <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] text-amber-800">Only an administrator can save these settings.</p> : null}
              <Field label="Business name" htmlFor="settings-name"><Input id="settings-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Email" htmlFor="settings-email"><Input id="settings-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
                <Field label="Phone" htmlFor="settings-phone"><Input id="settings-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
                <Field label="WhatsApp (digits only)" htmlFor="settings-whatsapp"><Input id="settings-whatsapp" value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
                <Field label="Business hours" htmlFor="settings-hours"><Input id="settings-hours" value={form.hours} onChange={(event) => setForm({ ...form, hours: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
              </div>
              <Field label="Address" htmlFor="settings-address"><Input id="settings-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
              <Field label="Service area" htmlFor="settings-area"><Textarea id="settings-area" rows={3} value={form.serviceArea} onChange={(event) => setForm({ ...form, serviceArea: event.target.value })} disabled={user?.role !== "ADMIN"} /></Field>
              {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
              <Button type="submit" loading={saving} disabled={user?.role !== "ADMIN"}><Save className="h-3.5 w-3.5" /> Save settings</Button>
            </form>
          )}
        </SectionCard>
        <div className="space-y-4">
          <SectionCard title="Public pages use these values">
            <p className="text-[10px] leading-5 text-muted">The public website shows these contact details. If they cannot load, the website uses its built-in defaults.</p>
            <div className="mt-3 rounded-lg bg-canvas p-3 text-[10px] leading-5 text-muted"><p className="font-semibold text-ink">Test after saving</p><p>Open the contact page and footer in a new tab. Confirm the phone, email and WhatsApp links all point to the same business.</p></div>
          </SectionCard>
          <SectionCard title="Email delivery">
            <div className="flex items-center justify-between border-b border-line pb-3 text-[10px]"><span className="text-muted">Provider</span><span className="font-semibold">Resend</span></div>
            <div className="mt-3 flex items-center justify-between text-[10px]"><span className="text-muted">Recent emails</span><span className="font-semibold">{logs.data?.length ?? 0}</span></div>
            <p className="mt-3 text-[9px] leading-4 text-muted">Email sending is set up in our system. If it is not set up, emails are only recorded and not sent.</p>
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Recently sent emails" className="mt-4" action={<span className="text-[9px] text-muted">Last 50</span>} noPadding>
        {logs.isLoading ? <Skeleton className="m-4 h-40" /> : !logs.data?.length ? <p className="px-5 py-10 text-center text-[10px] text-muted">No email activity recorded.</p> : (
          <div className="overflow-x-auto"><div className="min-w-[620px]">{logPager.pageItems.map((log) => <div key={log.id} className="grid grid-cols-[1fr_1fr_0.8fr_0.6fr_0.6fr] gap-3 border-b border-line px-5 py-2.5 text-[9px] last:border-0"><span className="truncate font-semibold">{log.subject}</span><span className="truncate text-muted">{log.to}</span><span className="text-muted">{log.template}</span><span><Badge tone={log.status === "SENT" ? "success" : log.status === "FAILED" ? "danger" : "neutral"}>{log.status}</Badge></span><span className="text-right text-muted">{formatDateTime(log.sentAt)}</span></div>)}</div></div>
        )}
        <div className="px-5"><Pagination page={logPager.page} totalPages={logPager.totalPages} total={logPager.total} pageSize={logPager.pageSize} onPageChange={logPager.setPage} /></div>
      </SectionCard>
    </div>
  );
}

interface ReportData { series: Array<{ month: string; revenue: number; expenses: number; projects: number; enquiries: number }>; totals: { revenue: number; expenses: number; margin: number }; summary: string }

export function AdminReportsPage() {
  const query = useQuery({ queryKey: ["admin-reports"], queryFn: () => apiGet<ReportData>("/admin/settings/reports") });
  const downloadCsv = () => {
    if (!query.data) return;
    const rows = [["Month", "Revenue", "Expenses", "Projects", "Enquiries"], ...query.data.series.map((row) => [row.month, row.revenue, row.expenses, row.projects, row.enquiries])];
    const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "drizz-solar-report.csv"; anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <DashboardPageHeader eyebrow="Business" title="Reports" description="Twelve-month view of confirmed payments, recorded costs, projects and enquiries." actions={<Button variant="secondary" size="sm" onClick={downloadCsv}><Download className="h-3.5 w-3.5" /> Export CSV</Button>} />
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError || !query.data ? <ErrorState onRetry={() => query.refetch()} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <MetricCard label="Confirmed revenue" value={formatNaira(query.data.totals.revenue)} tone="brand" />
            <MetricCard label="Recorded project expenses" value={formatNaira(query.data.totals.expenses)} />
            <MetricCard label="Contribution" value={formatNaira(query.data.totals.margin)} tone="sun" />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <SectionCard title="Revenue and expenses" description="Recorded project costs do not show your full profit and loss.">
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={query.data.series} margin={{ left: -20, right: 10, top: 10 }}>
                    <CartesianGrid stroke="#E3E1D8" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickFormatter={(value) => String(value).slice(5)} tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(value) => formatNaira(Number(value), true)} tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} width={62} />
                    <Tooltip formatter={(value) => formatNaira(Number(value))} contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: "#E3E1D8" }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#0C3B2E" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#A9D83B" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
            <SectionCard title="Sales activity">
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={query.data.series} margin={{ left: -28, right: 5, top: 10 }}>
                    <CartesianGrid stroke="#E3E1D8" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickFormatter={(value) => String(value).slice(5)} tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: "#7A817B" }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: "#E3E1D8" }} />
                    <Bar dataKey="enquiries" name="Enquiries" fill="#0C3B2E" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="projects" name="Projects" fill="#C7F45B" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
          </div>
          <div className="mt-4 rounded-2xl border border-line bg-white p-5"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">Summary</p><p className="mt-2 text-sm font-semibold">{query.data.summary}</p><p className="mt-1 text-[10px] leading-5 text-muted">Revenue includes online payments and payments recorded by staff. Project expenses are costs entered by staff. This is not a full accounting report.</p></div>
        </>
      )}
    </div>
  );
}

interface Notification { id: string; title: string; message: string; link: string | null; readAt: string | null; createdAt: string; type: string }

export function AdminNotificationsPage() {
  const query = useQuery({ queryKey: ["admin-notifications"], queryFn: () => apiGet<Notification[]>("/notifications") });
  const pager = usePagination(query.data, 10);
  return (
    <div>
      <DashboardPageHeader eyebrow="Business" title="Notifications" description="Updates about your account." actions={query.data?.some((item) => !item.readAt) ? <Button size="sm" variant="secondary" onClick={async () => { await apiPost("/notifications/read-all"); query.refetch(); }}>Mark all read</Button> : undefined} />
      <div className="mb-4"><PushToggle /></div>
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? <EmptyState title="No notifications" description="Admin alerts will appear here when something happens." icon={Bell} /> : (
        <><SectionCard noPadding>{pager.pageItems.map((item) => <div key={item.id} className={cn("flex gap-3 border-b border-line px-5 py-4 last:border-0", !item.readAt && "bg-sun-500/[0.06]")}><span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", item.readAt ? "bg-line" : "bg-sun-500")} /><div className="flex-1"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold">{item.title}</p><span className="text-[9px] text-muted">{formatDate(item.createdAt)}</span></div><p className="mt-1 text-[10px] leading-5 text-muted">{item.message}</p></div>{!item.readAt ? <button type="button" onClick={async () => { await apiPatch(`/notifications/${item.id}/read`); query.refetch(); }} className="text-[9px] font-bold text-brand-700">Mark read</button> : null}</div>)}</SectionCard><Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} /></>
      )}
    </div>
  );
}
