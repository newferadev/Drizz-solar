import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, ReceiptText, RotateCcw, Search, WalletCards } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination } from "@/components/ui/list-controls";
import { apiGet, apiPatch, apiPost, apiErrorMessage, openProtectedPdf } from "@/lib/api";
import { toast } from "sonner";

interface Payment {
  id: string; reference: string; paystackReference: string | null; amount: number; status: string; purpose: string; channel: string | null; paidAt: string | null; createdAt: string;
  customer: { id: string; firstName: string; lastName: string; email: string };
  invoice: { id: string; number: string } | null;
  project: { id: string; reference: string; title: string } | null;
}

interface Invoice {
  id: string; number: string; status: string; subtotal: number; tax: number; total: number; amountPaid: number; dueDate: string; issuedAt: string;
  customer: { id: string; firstName: string; lastName: string; email: string };
  project: { id: string; reference: string; title: string } | null;
  _count: { items: number };
}

interface CustomerOption { id: string; firstName: string; lastName: string; email: string }

const PAYMENT_PAGE_SIZE = 10;

export function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [manualOpen, setManualOpen] = useState(false);
  const [refund, setRefund] = useState<Payment | null>(null);
  const query = useQuery({
    queryKey: ["admin-payments", search, status, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(PAYMENT_PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      if (status !== "ALL") params.set("status", status);
      return apiGet<{ items: Payment[]; total: number }>(`/admin/payments?${params.toString()}`);
    },
  });
  const total = query.data?.items.filter((payment) => payment.status === "SUCCESS").reduce((sum, payment) => sum + payment.amount, 0) ?? 0;
  const totalItems = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAYMENT_PAGE_SIZE));

  return (
    <div>
      <DashboardPageHeader eyebrow="Finance" title="Payments" description="Confirmed online payments and payments our staff recorded by hand." actions={<Button size="sm" onClick={() => setManualOpen(true)}><Plus className="h-3.5 w-3.5" /> Record payment</Button>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search reference, customer or Paystack reference" className="h-9 pl-9 text-xs" /></div>
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 text-xs sm:w-40">{[["ALL", "All statuses"], ["SUCCESS", "Successful"], ["PENDING", "Pending"], ["FAILED", "Failed"], ["REFUNDED", "Refunded"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-white p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Shown revenue</p><p className="mt-1 font-display text-lg font-semibold tabular">{formatNaira(total)}</p></div>
        <div className="rounded-xl border border-line bg-white p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Transactions</p><p className="mt-1 font-display text-lg font-semibold tabular">{query.data?.items.length ?? 0}</p></div>
        <div className="rounded-xl border border-line bg-white p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Successful</p><p className="mt-1 font-display text-lg font-semibold tabular">{query.data?.items.filter((item) => item.status === "SUCCESS").length ?? 0}</p></div>
        <div className="rounded-xl border border-line bg-white p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Refunded</p><p className="mt-1 font-display text-lg font-semibold tabular">{query.data?.items.filter((item) => item.status === "REFUNDED").length ?? 0}</p></div>
      </div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? <EmptyState title="No payments yet" description="Online payments and bank transfers recorded by staff will appear here." icon={WalletCards} /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <div className="hidden min-w-[760px] grid-cols-[1.1fr_1.2fr_0.8fr_0.7fr_0.5fr] gap-3 border-b border-line bg-canvas px-5 py-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted md:grid"><span>Reference</span><span>Customer</span><span>Purpose</span><span>Date</span><span className="text-right">Amount</span></div>
          {query.data.items.map((payment) => (
            <div key={payment.id} className="grid min-w-[760px] gap-2 border-b border-line px-5 py-3 last:border-0 md:grid-cols-[1.1fr_1.2fr_0.8fr_0.7fr_0.5fr] md:items-center md:gap-3">
              <div><p className="text-[10px] font-semibold">{payment.reference}</p><p className="mt-0.5 text-[8px] text-muted">{payment.channel ?? payment.paystackReference ?? "—"}</p></div>
              <div><p className="text-[10px] font-semibold">{payment.customer.firstName} {payment.customer.lastName}</p><p className="mt-0.5 text-[8px] text-muted">{payment.customer.email}</p></div>
              <div><StatusBadge status={payment.status} /><p className="mt-1 text-[8px] text-muted">{payment.purpose.replaceAll("_", " ")}</p></div>
              <p className="text-[9px] text-muted">{formatDate(payment.paidAt ?? payment.createdAt)}</p>
              <div className="flex items-center justify-between gap-2 md:justify-end"><p className="text-[11px] font-bold tabular">{formatNaira(payment.amount)}</p>{payment.status === "SUCCESS" ? <button type="button" onClick={() => setRefund(payment)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted hover:text-red-600" aria-label="Record refund"><RotateCcw className="h-3 w-3" /></button> : null}</div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} total={totalItems} pageSize={PAYMENT_PAGE_SIZE} onPageChange={setPage} />
      <ManualPaymentModal open={manualOpen} onOpenChange={setManualOpen} onDone={() => query.refetch()} />
      <RefundModal payment={refund} onClose={() => setRefund(null)} onDone={() => query.refetch()} />
    </div>
  );
}

function ManualPaymentModal({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState({ customerId: "", amount: 0, purpose: "DEPOSIT", invoiceId: "", note: "", paidAt: "" });
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const customers = useQuery({ queryKey: ["admin-customers", "payment"], queryFn: () => apiGet<{ items: CustomerOption[] }>("/admin/customers?limit=100"), enabled: open });
  const invoices = useQuery({ queryKey: ["admin-invoices", "payment"], queryFn: () => apiGet<{ items: Invoice[] }>("/admin/invoices?limit=100"), enabled: open });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      await apiPost("/admin/payments/manual", { ...form, invoiceId: form.invoiceId || null, paidAt: form.paidAt ? new Date(form.paidAt).toISOString() : undefined });
      toast.success("Payment recorded."); onDone(); onOpenChange(false); setForm({ customerId: "", amount: 0, purpose: "DEPOSIT", invoiceId: "", note: "", paidAt: "" });
    } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Record a payment made by transfer or cash" description="Use this for a bank transfer or cash payment you have confirmed. It also updates the linked invoice." size="md">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Customer" htmlFor="manual-customer"><Select id="manual-customer" required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">Select customer</option>{customers.data?.items.map((customer) => <option key={customer.id} value={customer.id}>{customer.firstName} {customer.lastName} · {customer.email}</option>)}</Select></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Amount (₦)" htmlFor="manual-amount"><Input id="manual-amount" type="number" min={1} required value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} /></Field><Field label="Purpose" htmlFor="manual-purpose"><Select id="manual-purpose" value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })}><option value="DEPOSIT">Deposit</option><option value="MILESTONE">Milestone</option><option value="FINAL">Final payment</option><option value="MAINTENANCE">Maintenance</option></Select></Field></div>
        <Field label="Apply to invoice (optional)" htmlFor="manual-invoice"><Select id="manual-invoice" value={form.invoiceId} onChange={(event) => setForm({ ...form, invoiceId: event.target.value })}><option value="">No invoice</option>{invoices.data?.items.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.number} · {formatNaira(invoice.total - invoice.amountPaid)} balance</option>)}</Select></Field>
        <Field label="Payment date (optional)" htmlFor="manual-date"><Input id="manual-date" type="date" value={form.paidAt} onChange={(event) => setForm({ ...form, paidAt: event.target.value })} /></Field>
        <Field label="Internal note" htmlFor="manual-note"><Textarea id="manual-note" rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Bank reference or receipt note" /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Record payment</Button></div>
      </form>
    </Modal>
  );
}

function RefundModal({ payment, onClose, onDone }: { payment: Payment | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPost(`/admin/payments/${payment?.id}/refund`, { reason }); toast.success("Refund recorded."); onDone(); onClose(); setReason(""); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={Boolean(payment)} onOpenChange={(value) => { if (!value) onClose(); }} title="Record a refund" description={payment ? `${payment.reference} · ${formatNaira(payment.amount)}` : ""} size="sm">
      <form onSubmit={submit} className="space-y-3">
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">This records a refund in the platform. Process the actual Paystack refund in the Paystack dashboard, then reconcile it here.</p>
        <Field label="Reason" htmlFor="refund-reason"><Textarea id="refund-reason" rows={3} required value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" variant="danger" loading={saving}>Mark refunded</Button></div>
      </form>
    </Modal>
  );
}

const INVOICE_PAGE_SIZE = 10;

export function AdminInvoicesPage() {
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-invoices", status, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(INVOICE_PAGE_SIZE), page: String(page) });
      if (status !== "ALL") params.set("status", status);
      return apiGet<{ items: Invoice[]; total: number }>(`/admin/invoices?${params.toString()}`);
    },
  });
  const totalItems = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / INVOICE_PAGE_SIZE));
  const changeStatus = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) => apiPatch(`/admin/invoices/${id}`, { status: value }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-invoices"] }); toast.success("Invoice updated."); },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <DashboardPageHeader eyebrow="Finance" title="Invoices" description="Issue invoices, track balances and download PDFs." actions={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-3.5 w-3.5" /> New invoice</Button>} />
      <div className="mb-4 flex justify-end"><Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 w-44 text-xs">{["ALL", "DRAFT", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE", "VOID"].map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item.replaceAll("_", " ")}</option>)}</Select></div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? <EmptyState title="No invoices" description="Issue an invoice against a project or create one for a customer." actionLabel="New invoice" onAction={() => setCreateOpen(true)} icon={ReceiptText} /> : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {query.data.items.map((invoice) => (
            <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5 last:border-0">
              <div className="min-w-[160px]"><p className="text-[10px] font-bold">{invoice.number}</p><p className="mt-0.5 text-[9px] text-muted">{invoice.customer.firstName} {invoice.customer.lastName} · {invoice._count.items} items</p></div>
              <div className="text-[9px] text-muted">Due {formatDate(invoice.dueDate)}</div>
              <div className="text-right"><p className="text-[11px] font-bold tabular">{formatNaira(invoice.total)}</p><p className="text-[8px] text-muted">{formatNaira(invoice.amountPaid)} paid</p></div>
              <Select value={invoice.status} onChange={(event) => changeStatus.mutate({ id: invoice.id, value: event.target.value })} className="h-8 w-36 text-[10px]">{["DRAFT", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE", "VOID"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select>
              <button type="button" onClick={() => void openProtectedPdf(`/documents/invoices/${invoice.id}.pdf`).catch((error) => toast.error(apiErrorMessage(error)))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted hover:text-brand-900" aria-label="Download invoice"><Download className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} total={totalItems} pageSize={INVOICE_PAGE_SIZE} onPageChange={setPage} />
      <CreateInvoiceModal open={createOpen} onOpenChange={setCreateOpen} onDone={() => queryClient.invalidateQueries({ queryKey: ["admin-invoices"] })} />
    </div>
  );
}

function CreateInvoiceModal({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState({ customerId: "", projectId: "", dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]!, notes: "", tax: 0 });
  const [items, setItems] = useState([{ description: "Professional services", quantity: 1, unitPrice: 0 }]);
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const customers = useQuery({ queryKey: ["admin-customers", "invoice"], queryFn: () => apiGet<{ items: CustomerOption[] }>("/admin/customers?limit=100"), enabled: open });
  const projects = useQuery({ queryKey: ["admin-projects", "invoice"], queryFn: () => apiGet<{ items: Array<{ id: string; title: string; reference: string }> }>("/admin/projects?limit=100"), enabled: open });
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      await apiPost("/admin/invoices", { ...form, projectId: form.projectId || null, tax: form.tax, items, dueDate: new Date(`${form.dueDate}T23:59:59`).toISOString() });
      toast.success("Invoice created."); onDone(); onOpenChange(false);
    } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Create an invoice" description="We calculate the invoice totals and link the invoice to the customer." size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer" htmlFor="invoice-customer"><Select id="invoice-customer" required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">Select customer</option>{customers.data?.items.map((customer) => <option key={customer.id} value={customer.id}>{customer.firstName} {customer.lastName} · {customer.email}</option>)}</Select></Field>
          <Field label="Project (optional)" htmlFor="invoice-project"><Select id="invoice-project" value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}><option value="">No project</option>{projects.data?.items.map((project) => <option key={project.id} value={project.id}>{project.reference} · {project.title}</option>)}</Select></Field>
          <Field label="Due date" htmlFor="invoice-due"><Input id="invoice-due" type="date" required value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
          <Field label="Tax amount (₦)" htmlFor="invoice-tax"><Input id="invoice-tax" type="number" min={0} value={form.tax} onChange={(event) => setForm({ ...form, tax: Number(event.target.value) })} /></Field>
        </div>
        <div>
          <Label>Line items</Label>
          <div className="space-y-2">
            {items.map((item, index) => (
              <div key={index} className="grid grid-cols-[1fr_60px_100px] gap-2">
                <Input value={item.description} onChange={(event) => setItems(items.map((row, rowIndex) => rowIndex === index ? { ...row, description: event.target.value } : row))} placeholder="Description" className="h-8 text-[10px]" />
                <Input type="number" min={0.01} value={item.quantity} onChange={(event) => setItems(items.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: Number(event.target.value) } : row))} className="h-8 text-[10px]" aria-label="Quantity" />
                <Input type="number" min={0} value={item.unitPrice} onChange={(event) => setItems(items.map((row, rowIndex) => rowIndex === index ? { ...row, unitPrice: Number(event.target.value) } : row))} className="h-8 text-[10px]" aria-label="Unit price" />
              </div>
            ))}
          </div>
          <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setItems([...items, { description: "", quantity: 1, unitPrice: 0 }])}><Plus className="h-3.5 w-3.5" /> Add line</Button>
        </div>
        <Field label="Notes" htmlFor="invoice-notes"><Textarea id="invoice-notes" rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
        <div className="ms-auto max-w-xs"><DataRow label="Subtotal" value={formatNaira(subtotal)} /><DataRow label="Tax" value={formatNaira(form.tax)} /><div className="flex justify-between pt-2 text-sm font-bold"><span>Total</span><span className="tabular">{formatNaira(subtotal + form.tax)}</span></div></div>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Create invoice</Button></div>
      </form>
    </Modal>
  );
}
