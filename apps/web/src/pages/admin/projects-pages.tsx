import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, CircleDollarSign, ImagePlus, MapPin, Plus, Search, ShieldCheck, UserCheck } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, MetricCard, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, useViewMode } from "@/components/ui/list-controls";
import { CloudinaryUpload } from "@/components/upload/cloudinary-upload";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

interface ProjectListItem {
  id: string; reference: string; title: string; status: string; progress: number; capacityKw: number | null; address: string; createdAt: string;
  customer: { firstName: string; lastName: string; phone: string; email: string };
  manager: { firstName: string; lastName: string } | null;
  _count: { milestones: number; images: number };
}

interface ProjectDetail extends Omit<ProjectListItem, "_count"> {
  description: string | null; startDate: string | null; completionDate: string | null; notes: string | null; internalNotes: string | null; customerSignedOffAt: string | null; customerSignoffName: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string; email: string; customerProfile: { city: string | null; state: string | null } | null };
  milestones: Array<{ id: string; name: string; description: string | null; status: string; completedAt: string | null; dueDate: string | null }>;
  equipment: Array<{ id: string; name: string; model: string | null; serialNumber: string | null; quantity: number }>;
  images: Array<{ id: string; url: string; caption: string | null }>;
  expenses: Array<{ id: string; description: string; amount: number; date: string }>;
  invoices: Array<{ id: string; number: string; total: number; amountPaid: number; status: string }>;
  payments: Array<{ id: string; reference: string; amount: number; status: string; purpose: string; paidAt: string | null }>;
  quotation: { id: string; reference: string; total: number } | null;
}

const statuses = ["APPROVED", "PAYMENT_PENDING", "PROCUREMENT", "INSTALLATION", "TESTING", "HANDOVER", "COMPLETED", "ON_HOLD", "CANCELLED"];

const PROJECT_PAGE_SIZE = 9;

export function AdminProjectsPage() {
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-projects", "grid");
  const query = useQuery({
    queryKey: ["admin-projects", status, search, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(PROJECT_PAGE_SIZE), page: String(page) });
      if (status !== "ALL") params.set("status", status);
      if (search) params.set("search", search);
      return apiGet<{ items: ProjectListItem[]; total: number }>(`/admin/projects?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PROJECT_PAGE_SIZE));
  return (
    <div>
      <DashboardPageHeader eyebrow="Delivery" title="Projects" description="Installation pipeline, milestones and site records." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search reference, title or customer" className="h-9 pl-9 text-xs" /></div>
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 text-xs sm:w-48"><option value="ALL">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select>
      </div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? (
        <EmptyState title="No projects" description="Accept a quotation to create a project automatically, or add one from a customer record." icon={UserCheck} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
          {query.data.items.map((project) => (
            <Link key={project.id} to={`/admin/projects/${project.id}`} className="group rounded-2xl border border-line bg-white p-5 transition hover:border-brand-900/25">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{project.reference}</p><h2 className="mt-1.5 font-display text-base font-semibold tracking-tight">{project.title}</h2></div><StatusBadge status={project.status} /></div>
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted"><MapPin className="h-3 w-3" /> {project.address}</p>
              <p className="mt-1 text-[10px] text-muted">{project.customer.firstName} {project.customer.lastName}{project.capacityKw ? ` · ${project.capacityKw} kW` : ""}</p>
              <div className="mt-4 flex items-center gap-3"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand-800" style={{ width: `${project.progress}%` }} /></div><span className="text-[10px] font-bold tabular">{project.progress}%</span></div>
              <div className="mt-3 flex items-center justify-between text-[9px] text-muted"><span>{project._count.milestones} milestones · {project._count.images} photos</span><span className="flex items-center gap-1 font-bold text-brand-700">Manage <ArrowRight className="h-3 w-3" /></span></div>
            </Link>
          ))}
        </div>
        <Pagination page={page} totalPages={totalPages} total={total} pageSize={PROJECT_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminProjectDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const [signoffOpen, setSignoffOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const query = useQuery({ queryKey: ["admin-project", id], queryFn: () => apiGet<ProjectDetail>(`/admin/projects/${id}`), enabled: Boolean(id) });

  const patch = useMutation({
    mutationFn: (payload: Record<string, unknown>) => apiPatch(`/admin/projects/${id}`, payload),
    onSuccess: () => { toast.success("Project updated."); queryClient.invalidateQueries({ queryKey: ["admin-project", id] }); queryClient.invalidateQueries({ queryKey: ["admin-projects"] }); },
    onError: (err) => setError(apiErrorMessage(err)),
  });
  const milestone = useMutation({
    mutationFn: ({ milestoneId, status }: { milestoneId: string; status: string }) => apiPatch(`/admin/projects/${id}/milestones/${milestoneId}`, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-project", id] }); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
  const image = useMutation({
    mutationFn: (url: string) => apiPost(`/admin/projects/${id}/images`, { url, caption: "Site progress" }),
    onSuccess: () => { toast.success("Photo added."); queryClient.invalidateQueries({ queryKey: ["admin-project", id] }); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (query.isLoading) return <Skeleton className="h-96" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const project = query.data;
  const paid = project.payments.filter((payment) => payment.status === "SUCCESS").reduce((sum, payment) => sum + payment.amount, 0);
  const expenses = project.expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <div>
      <Link to="/admin/projects" className="mb-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Projects</Link>
      <DashboardPageHeader
        eyebrow={project.reference}
        title={project.title}
        description={`${project.customer.firstName} ${project.customer.lastName} · ${project.address}`}
        actions={<><StatusBadge status={project.status} /><a href={`tel:${project.customer.phone}`}><Button variant="secondary" size="sm">Call customer</Button></a><Button size="sm" onClick={() => setSignoffOpen(true)}><UserCheck className="h-3.5 w-3.5" /> Record sign-off</Button></>}
      />
      {error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-[10px] text-red-700">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Progress" value={`${project.progress}%`} note={project.status.replaceAll("_", " ").toLowerCase()} />
        <MetricCard label="Contract value" value={formatNaira(project.quotation?.total ?? 0)} note={project.quotation?.reference ?? "No quotation linked"} />
        <MetricCard label="Paid" value={formatNaira(paid)} note={formatNaira(project.invoices.reduce((sum, invoice) => sum + (invoice.total - invoice.amountPaid), 0)) + " outstanding"} tone="brand" />
        <MetricCard label="Project expenses" value={formatNaira(expenses)} note="Recorded costs" />
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          <SectionCard title="Milestones" description="Customers see these updates in their portal.">
            <div className="space-y-2">
              {project.milestones.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
                  <div><p className="text-[11px] font-semibold">{item.name}</p><p className="mt-0.5 text-[9px] text-muted">{item.completedAt ? `Completed ${formatDate(item.completedAt)}` : item.dueDate ? `Due ${formatDate(item.dueDate)}` : "No due date"}</p></div>
                  <Select value={item.status} onChange={(event) => milestone.mutate({ milestoneId: item.id, status: event.target.value })} className="h-8 w-36 text-[10px]"><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></Select>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Site photos" action={<span className="text-[9px] text-muted">{project.images.length} images</span>}>
            {project.images.length ? <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{project.images.map((item) => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><img src={item.url} alt={item.caption ?? "Site"} className="aspect-square w-full rounded-xl object-cover" loading="lazy" /></a>)}</div> : <p className="mb-4 text-[10px] text-muted">No site photos uploaded yet.</p>}
            <CloudinaryUpload onUploaded={(urls) => { if (urls[0]) image.mutate(urls[0]); }} maxFiles={1} label="Upload progress photo" accept="image/*" />
          </SectionCard>
          <SectionCard title="Equipment record" action={<Button variant="secondary" size="sm" onClick={() => setEquipmentOpen(true)}><Plus className="h-3.5 w-3.5" /> Add</Button>}>
            {project.equipment.length ? <div className="space-y-2">{project.equipment.map((item) => <div key={item.id} className="flex items-center justify-between border-b border-line pb-2 text-[10px] last:border-0 last:pb-0"><div><p className="font-semibold">{item.quantity} × {item.name}</p><p className="mt-0.5 text-[9px] text-muted">{item.model ?? "Model on file"}{item.serialNumber ? ` · ${item.serialNumber}` : ""}</p></div><ShieldCheck className="h-3.5 w-3.5 text-brand-600" /></div>)}</div> : <p className="text-[10px] text-muted">No equipment captured. Add serial numbers for warranty records.</p>}
          </SectionCard>
        </div>
        <div className="space-y-4">
          <SectionCard title="Project controls">
            <Field label="Status" htmlFor="project-status"><Select id="project-status" value={project.status} onChange={(event) => patch.mutate({ status: event.target.value })}>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select></Field>
            <Field label="Progress" htmlFor="project-progress"><Input key={project.progress} id="project-progress" type="number" min={0} max={100} defaultValue={project.progress} onBlur={(event) => { const value = Number(event.target.value); if (Number.isFinite(value) && value >= 0 && value <= 100) patch.mutate({ progress: value }); else event.target.value = String(project.progress); }} /></Field>
            <div className="grid grid-cols-2 gap-2"><DataRow label="Start" value={project.startDate ? formatDate(project.startDate) : "—"} /><DataRow label="Finish" value={project.completionDate ? formatDate(project.completionDate) : "—"} /></div>
            <Field label="Customer-facing notes" htmlFor="project-notes"><Textarea id="project-notes" rows={3} defaultValue={project.notes ?? ""} onBlur={(event) => patch.mutate({ notes: event.target.value })} placeholder="Visible in the customer portal…" /></Field>
            <Field label="Internal notes" htmlFor="project-internal"><Textarea id="project-internal" rows={3} defaultValue={project.internalNotes ?? ""} onBlur={(event) => patch.mutate({ internalNotes: event.target.value })} placeholder="Only staff see this…" /></Field>
          </SectionCard>
          <SectionCard title="Customer">
            <DataRow label="Name" value={`${project.customer.firstName} ${project.customer.lastName}`} />
            <DataRow label="Phone" value={project.customer.phone} />
            <DataRow label="Email" value={project.customer.email} />
            <DataRow label="Sign-off" value={project.customerSignedOffAt ? `${formatDate(project.customerSignedOffAt)}${project.customerSignoffName ? ` · ${project.customerSignoffName}` : ""}` : "Pending"} />
            {project.quotation ? <Link to={`/admin/quotations/${project.quotation.id}`} className="mt-3 inline-flex text-[10px] font-bold text-brand-700">View quotation →</Link> : null}
          </SectionCard>
          <SectionCard title="Invoices and payments">
            {project.invoices.map((invoice) => <div key={invoice.id} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{invoice.number}</p><p className="text-[9px] text-muted">{formatNaira(invoice.amountPaid)} / {formatNaira(invoice.total)}</p></div><StatusBadge status={invoice.status} /></div>)}
            {project.payments.slice(0, 4).map((payment) => <div key={payment.id} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{payment.reference}</p><p className="text-[9px] text-muted">{payment.purpose.replaceAll("_", " ")}</p></div><span className="font-bold tabular">{formatNaira(payment.amount)}</span></div>)}
            <Link to="/admin/payments" className="mt-3 inline-flex text-[10px] font-bold text-brand-700">Open payments →</Link>
          </SectionCard>
          <SectionCard title="Expenses" action={<Button variant="secondary" size="sm" onClick={() => setExpenseOpen(true)}><Plus className="h-3.5 w-3.5" /></Button>}>
            {project.expenses.length ? project.expenses.map((expense) => <div key={expense.id} className="flex items-center justify-between border-b border-line py-2 text-[10px] last:border-0"><div><p className="font-semibold">{expense.description}</p><p className="text-[9px] text-muted">{formatDate(expense.date)}</p></div><span className="font-bold tabular">{formatNaira(expense.amount)}</span></div>) : <p className="text-[10px] text-muted">No expenses recorded.</p>}
          </SectionCard>
        </div>
      </div>
      <EquipmentModal open={equipmentOpen} onOpenChange={setEquipmentOpen} projectId={project.id} onDone={() => queryClient.invalidateQueries({ queryKey: ["admin-project", id] })} />
      <SignoffModal open={signoffOpen} onOpenChange={setSignoffOpen} projectId={project.id} onDone={() => queryClient.invalidateQueries({ queryKey: ["admin-project", id] })} />
      <ExpenseModal open={expenseOpen} onOpenChange={setExpenseOpen} projectId={project.id} onDone={() => queryClient.invalidateQueries({ queryKey: ["admin-project", id] })} />
    </div>
  );
}

function EquipmentModal({ open, onOpenChange, projectId, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; projectId: string; onDone: () => void }) {
  const [form, setForm] = useState({ name: "", model: "", serialNumber: "", quantity: 1, manufacturer: "", warrantyMonths: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      await apiPost(`/admin/projects/${projectId}/equipment`, { ...form, warrantyMonths: form.warrantyMonths || undefined });
      toast.success("Equipment added."); onDone(); onOpenChange(false); setForm({ name: "", model: "", serialNumber: "", quantity: 1, manufacturer: "", warrantyMonths: 0 });
    } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add installed equipment" description="We use the model and serial number for the warranty record." size="md">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Equipment name" htmlFor="eq-name"><Input id="eq-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. 5 kW hybrid inverter" /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Manufacturer" htmlFor="eq-manufacturer"><Input id="eq-manufacturer" value={form.manufacturer} onChange={(event) => setForm({ ...form, manufacturer: event.target.value })} /></Field><Field label="Model" htmlFor="eq-model"><Input id="eq-model" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} /></Field></div>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Serial number" htmlFor="eq-serial"><Input id="eq-serial" value={form.serialNumber} onChange={(event) => setForm({ ...form, serialNumber: event.target.value })} /></Field><Field label="Quantity" htmlFor="eq-quantity"><Input id="eq-quantity" type="number" min={1} value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></Field></div>
        <Field label="Warranty months (optional)" htmlFor="eq-warranty" hint="Use the maker's real term. We create a warranty record when you fill this."><Input id="eq-warranty" type="number" min={0} value={form.warrantyMonths} onChange={(event) => setForm({ ...form, warrantyMonths: Number(event.target.value) })} /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Add equipment</Button></div>
      </form>
    </Modal>
  );
}

function SignoffModal({ open, onOpenChange, projectId, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; projectId: string; onDone: () => void }) {
  const [name, setName] = useState(""); const [notes, setNotes] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPost(`/admin/projects/${projectId}/signoff`, { name, notes }); toast.success("Customer sign-off recorded."); onDone(); onOpenChange(false); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Record customer sign-off" description="This marks the project as complete and saves the name of the person who signed." size="md">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Signed off by" htmlFor="signoff-name"><Input id="signoff-name" required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Handover notes" htmlFor="signoff-notes"><Textarea id="signoff-notes" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}><Check className="h-3.5 w-3.5" /> Complete project</Button></div>
      </form>
    </Modal>
  );
}

function ExpenseModal({ open, onOpenChange, projectId, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; projectId: string; onDone: () => void }) {
  const [form, setForm] = useState({ description: "", amount: 0 }); const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPost(`/admin/projects/${projectId}/expenses`, form); toast.success("Expense recorded."); onDone(); onOpenChange(false); setForm({ description: "", amount: 0 }); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Record a project expense" description="Track the cost here. Customers cannot see this." size="sm">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Description" htmlFor="expense-description"><Input id="expense-description" required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
        <Field label="Amount (₦)" htmlFor="expense-amount"><Input id="expense-amount" type="number" min={1} required value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Save expense</Button></div>
      </form>
    </Modal>
  );
}
