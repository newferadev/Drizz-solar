import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Mail, MapPin, Phone, Plus, Search, UserRound, UsersRound } from "lucide-react";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

interface CustomerListItem {
  id: string; firstName: string; lastName: string; email: string; phone: string; status: string; createdAt: string;
  customerProfile: { city: string | null; state: string | null; address: string | null; companyName: string | null } | null;
  _count: { projectsOwned: number; quotationsOwned: number; ownedEnquiries: number };
}

interface CustomerDetail {
  id: string; firstName: string; lastName: string; email: string; phone: string; status: string; createdAt: string; emailVerifiedAt: string | null;
  customerProfile: { city: string | null; state: string | null; address: string | null; companyName: string | null; notes: string | null } | null;
  ownedEnquiries: Array<{ id: string; reference: string; status: string; createdAt: string }>;
  quotationsOwned: Array<{ id: string; reference: string; title: string; total: number; status: string }>;
  projectsOwned: Array<{ id: string; reference: string; title: string; status: string; progress: number }>;
  payments: Array<{ id: string; reference: string; amount: number; status: string; paidAt: string | null }>;
  invoices: Array<{ id: string; number: string; total: number; amountPaid: number; status: string }>;
}

const CUSTOMER_PAGE_SIZE = 10;

export function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [mode, setMode] = useViewMode("admin-customers", "list");
  const query = useQuery({
    queryKey: ["admin-customers", search, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(CUSTOMER_PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      return apiGet<{ items: CustomerListItem[]; total: number }>(`/admin/customers?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE));

  return (
    <div>
      <DashboardPageHeader eyebrow="Relationships" title="Customers" description="Customer accounts, projects and payment history." actions={<><ViewToggle mode={mode} onChange={setMode} /><Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-3.5 w-3.5" /> Add customer</Button></>} />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, email or phone" className="h-9 pl-9 text-xs" /></div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? (
        <EmptyState title="No customers found" description="Convert an enquiry or add a customer record to start a project." actionLabel="Add customer" onAction={() => setNewOpen(true)} icon={UsersRound} />
      ) : (
        <>
          {mode === "list" ? (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas text-[8px] font-bold uppercase tracking-[0.14em] text-muted">
                    <th className="px-5 py-3 font-bold">Customer</th>
                    <th className="px-3 py-3 font-bold">Phone</th>
                    <th className="px-3 py-3 font-bold">Location</th>
                    <th className="px-3 py-3 text-center font-bold">Enquiries</th>
                    <th className="px-3 py-3 text-center font-bold">Quotes</th>
                    <th className="px-3 py-3 text-center font-bold">Projects</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-3 py-3 font-bold">Joined</th>
                    <th className="px-5 py-3 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((customer) => (
                    <tr key={customer.id} className="border-b border-line transition last:border-0 hover:bg-canvas">
                      <td className="px-5 py-3">
                        <p className="text-[11px] font-semibold">{customer.firstName} {customer.lastName}</p>
                        <p className="mt-0.5 text-[9px] text-muted">{customer.email}</p>
                      </td>
                      <td className="px-3 py-3 text-[10px] text-muted">{customer.phone}</td>
                      <td className="px-3 py-3 text-[10px] text-muted">{customer.customerProfile?.city ?? "—"}{customer.customerProfile?.state ? `, ${customer.customerProfile.state}` : ""}</td>
                      <td className="px-3 py-3 text-center text-[11px] font-semibold tabular">{customer._count.ownedEnquiries}</td>
                      <td className="px-3 py-3 text-center text-[11px] font-semibold tabular">{customer._count.quotationsOwned}</td>
                      <td className="px-3 py-3 text-center text-[11px] font-semibold tabular">{customer._count.projectsOwned}</td>
                      <td className="px-3 py-3"><StatusBadge status={customer.status} /></td>
                      <td className="px-3 py-3 text-[10px] text-muted">{formatDate(customer.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" onClick={() => setSelected(customer.id)} className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-700 hover:text-brand-900">
                          View <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {query.data.items.map((customer) => (
                <button key={customer.id} type="button" onClick={() => setSelected(customer.id)} className="rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand-900/25">
                  <div className="flex items-start justify-between gap-3"><div><p className="font-display text-base font-semibold tracking-tight">{customer.firstName} {customer.lastName}</p><p className="mt-1 text-[10px] text-muted">{customer.email}</p></div><StatusBadge status={customer.status} /></div>
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted"><MapPin className="h-3 w-3" /> {customer.customerProfile?.city ?? "City on file"}{customer.customerProfile?.state ? `, ${customer.customerProfile.state}` : ""}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                    <div><p className="font-display text-base font-semibold tabular">{customer._count.ownedEnquiries}</p><p className="text-[8px] text-muted">Enquiries</p></div>
                    <div><p className="font-display text-base font-semibold tabular">{customer._count.quotationsOwned}</p><p className="text-[8px] text-muted">Quotes</p></div>
                    <div><p className="font-display text-base font-semibold tabular">{customer._count.projectsOwned}</p><p className="text-[8px] text-muted">Projects</p></div>
                  </div>
                </button>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={CUSTOMER_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
      <CustomerDetailModal customerId={selected} onClose={() => setSelected(null)} />
      <NewCustomerModal open={newOpen} onOpenChange={setNewOpen} onCreated={() => query.refetch()} />
    </div>
  );
}

function CustomerDetailModal({ customerId, onClose }: { customerId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["admin-customer", customerId], queryFn: () => apiGet<CustomerDetail>(`/admin/customers/${customerId}`), enabled: Boolean(customerId) });
  const update = useMutation({
    mutationFn: (status: string) => apiPatch(`/admin/customers/${customerId}`, { status }),
    onSuccess: () => { toast.success("Customer status updated."); queryClient.invalidateQueries({ queryKey: ["admin-customer", customerId] }); queryClient.invalidateQueries({ queryKey: ["admin-customers"] }); },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  return (
    <Modal open={Boolean(customerId)} onOpenChange={(value) => { if (!value) onClose(); }} title={query.data ? `${query.data.firstName} ${query.data.lastName}` : "Customer"} description={query.data?.email} size="xl">
      {query.isLoading ? <Skeleton className="h-64" /> : query.isError || !query.data ? <ErrorState onRetry={() => query.refetch()} /> : (
        <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-4">
            <div className="rounded-xl border border-line p-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">Profile</p><StatusBadge status={query.data.status} /></div>
              <DataRow label="Email" value={query.data.email} />
              <DataRow label="Phone" value={query.data.phone} />
              <DataRow label="Company" value={query.data.customerProfile?.companyName ?? "—"} />
              <DataRow label="Address" value={query.data.customerProfile?.address ?? "—"} />
              <DataRow label="Location" value={`${query.data.customerProfile?.city ?? "—"}, ${query.data.customerProfile?.state ?? "—"}`} />
              <DataRow label="Email verified" value={query.data.emailVerifiedAt ? "Yes" : "No"} />
              <DataRow label="Joined" value={formatDate(query.data.createdAt)} />
              <div className="mt-3 flex flex-wrap gap-2"><a href={`mailto:${query.data.email}`}><Button variant="secondary" size="sm"><Mail className="h-3.5 w-3.5" /> Email</Button></a><a href={`tel:${query.data.phone}`}><Button variant="secondary" size="sm"><Phone className="h-3.5 w-3.5" /> Call</Button></a></div>
            </div>
            <SectionCard title="Account status">
              <Select value={query.data.status} onChange={(event) => update.mutate(event.target.value)} className="h-9 text-xs" disabled={update.isPending}><option value="ACTIVE">Active</option><option value="PENDING">Pending</option><option value="SUSPENDED">Suspended</option></Select>
              <p className="mt-2 text-[9px] leading-4 text-muted">When you suspend an account, the customer cannot sign in. We also sign them out on all their devices.</p>
            </SectionCard>
          </div>
          <div className="space-y-4">
            <SectionCard title="Projects">
              {query.data.projectsOwned.length ? query.data.projectsOwned.map((project) => <Link key={project.id} to={`/admin/projects/${project.id}`} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{project.title}</p><p className="mt-0.5 text-[9px] text-muted">{project.reference} · {project.progress}%</p></div><StatusBadge status={project.status} /></Link>) : <p className="text-[10px] text-muted">No projects.</p>}
            </SectionCard>
            <SectionCard title="Quotations">
              {query.data.quotationsOwned.length ? query.data.quotationsOwned.map((quote) => <Link key={quote.id} to={`/admin/quotations/${quote.id}`} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{quote.reference}</p><p className="mt-0.5 text-[9px] text-muted">{quote.title}</p></div><span className="font-bold tabular">{formatNaira(quote.total)}</span></Link>) : <p className="text-[10px] text-muted">No quotations.</p>}
            </SectionCard>
            <SectionCard title="Recent payments">
              {query.data.payments.length ? query.data.payments.slice(0, 4).map((payment) => <div key={payment.id} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{payment.reference}</p><p className="mt-0.5 text-[9px] text-muted">{formatDate(payment.paidAt)}</p></div><span className="font-bold tabular">{formatNaira(payment.amount)}</span></div>) : <p className="text-[10px] text-muted">No payments.</p>}
            </SectionCard>
          </div>
        </div>
      )}
    </Modal>
  );
}

function NewCustomerModal({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "", address: "", city: "", state: "Lagos" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiPost("/admin/customers", { ...form, password: form.password || undefined });
      toast.success("Customer account created.");
      onCreated();
      onOpenChange(false);
      setForm({ firstName: "", lastName: "", email: "", phone: "", password: "", address: "", city: "", state: "Lagos" });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add a customer" description="Create an account for a customer who did not send a request through the website." size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="new-first"><Input id="new-first" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></Field>
          <Field label="Last name" htmlFor="new-last"><Input id="new-last" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></Field>
          <Field label="Email" htmlFor="new-email"><Input id="new-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="Phone" htmlFor="new-phone"><Input id="new-phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
        </div>
        <Field label="Temporary password" htmlFor="new-password" hint="Optional. If you leave this blank, a temporary password is created. Ask the customer to change it."><Input id="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></Field>
        <Field label="Address" htmlFor="new-address"><Input id="new-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="City" htmlFor="new-city"><Input id="new-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></Field><Field label="State" htmlFor="new-state"><Select id="new-state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>{["Lagos", "Ogun", "Oyo", "FCT — Abuja", "Other"].map((state) => <option key={state}>{state}</option>)}</Select></Field></div>
        {error ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-[10px] text-red-700">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-4"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Create customer</Button></div>
      </form>
    </Modal>
  );
}

export function AdminStaffPage() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useViewMode("admin-staff", "grid");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "", role: "STAFF" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const query = useQuery({ queryKey: ["admin-staff"], queryFn: () => apiGet<Array<{ id: string; firstName: string; lastName: string; email: string; phone: string; role: string; status: string; lastLoginAt: string | null; _count: { assignedProjects: number; assignedTickets: number; assignedInspections: number } }>>("/admin/customers/staff") });
  const pager = usePagination(query.data, 6);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      await apiPost("/admin/customers/staff", form);
      toast.success("Team member added."); setOpen(false); query.refetch();
      setForm({ firstName: "", lastName: "", email: "", phone: "", password: "", role: "STAFF" });
    } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <div>
      <DashboardPageHeader eyebrow="Business" title="Team" description="Administrators and staff accounts. Staff cannot change business settings." actions={<><ViewToggle mode={mode} onChange={setMode} /><Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Add team member</Button></>} />
      {query.isLoading ? <Skeleton className="h-64" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : (
        <>
        <div className={mode === "grid" ? "grid gap-3 md:grid-cols-2 lg:grid-cols-3" : "space-y-3"}>
          {pager.pageItems.map((member) => (
            <div key={member.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-sun-500">{member.firstName.charAt(0)}{member.lastName.charAt(0)}</span><StatusBadge status={member.role} /></div>
              <p className="mt-3 font-display text-base font-semibold">{member.firstName} {member.lastName}</p>
              <p className="mt-1 text-[10px] text-muted">{member.email}</p>
              <p className="mt-0.5 text-[10px] text-muted">{member.phone}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-[9px]"><div><p className="font-display text-sm font-semibold">{member._count.assignedProjects}</p><p className="text-muted">Projects</p></div><div><p className="font-display text-sm font-semibold">{member._count.assignedInspections}</p><p className="text-muted">Visits</p></div><div><p className="font-display text-sm font-semibold">{member._count.assignedTickets}</p><p className="text-muted">Tickets</p></div></div>
            </div>
          ))}
          {!query.data?.length ? <div className="col-span-full"><EmptyState title="No team accounts" description="Add a staff account to delegate enquiries and projects." icon={UserRound} /></div> : null}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
      <Modal open={open} onOpenChange={setOpen} title="Add a team member" description="Staff can manage customers and operations. Administrators can also change settings." size="lg">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="staff-first"><Input id="staff-first" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></Field>
            <Field label="Last name" htmlFor="staff-last"><Input id="staff-last" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></Field>
            <Field label="Email" htmlFor="staff-email"><Input id="staff-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label="Phone" htmlFor="staff-phone"><Input id="staff-phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
            <Field label="Password" htmlFor="staff-password"><Input id="staff-password" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></Field>
            <Field label="Role" htmlFor="staff-role"><Select id="staff-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="STAFF">Staff</option><option value="ADMIN">Administrator</option></Select></Field>
          </div>
          {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
          <div className="flex justify-end border-t border-line pt-4"><Button type="submit" loading={saving}>Add member</Button></div>
        </form>
      </Modal>
    </div>
  );
}
