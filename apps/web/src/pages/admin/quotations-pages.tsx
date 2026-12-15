import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Download, FileText, Plus, Search, Send, Trash2 } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, useViewMode } from "@/components/ui/list-controls";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface QuotationList {
  id: string; reference: string; title: string; status: string; total: number; validUntil: string; createdAt: string;
  customer: { id: string; firstName: string; lastName: string; email: string } | null;
  enquiry: { id: string; reference: string; name: string } | null;
  project: { id: string; reference: string } | null;
  _count: { items: number };
}

interface QuoteItem { id?: string; productId?: string | null; description: string; category: string; quantity: number; unitPrice: number }
interface Product { id: string; name: string; sku: string; category: string; price: number; active: boolean }
interface Customer { id: string; firstName: string; lastName: string; email: string }

interface QuotationDetail extends QuotationList {
  publicToken: string;
  subtotal: number; discount: number; taxRate: number; taxAmount: number;
  paymentTerms: string; notes: string | null; sentAt: string | null; acceptedAt: string | null; rejectedAt: string | null;
  items: Array<QuoteItem & { id: string; total: number }>;
  customer: { id: string; firstName: string; lastName: string; email: string; phone: string } | null;
  enquiry: { id: string; reference: string; name: string; email: string; phone: string; city: string; state: string } | null;
}

const statuses = ["ALL", "DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED", "CANCELLED"];

const QUOTATION_PAGE_SIZE = 10;

export function AdminQuotationsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-quotations", "list");
  const query = useQuery({
    queryKey: ["admin-quotations", search, status, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(QUOTATION_PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      if (status !== "ALL") params.set("status", status);
      return apiGet<{ items: QuotationList[]; total: number }>(`/admin/quotations?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / QUOTATION_PAGE_SIZE));
  return (
    <div>
      <DashboardPageHeader eyebrow="Sales" title="Quotations" description="Build itemised proposals, set payment terms and send a secure review link." actions={<><ViewToggle mode={mode} onChange={setMode} /><Link to="/admin/quotations/new"><Button size="sm"><Plus className="h-3.5 w-3.5" /> New quotation</Button></Link></>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search reference, title or customer" className="h-9 pl-9 text-xs" /></div>
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 text-xs sm:w-44">{statuses.map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item}</option>)}</Select>
      </div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? (
        <EmptyState title="No quotations yet" description="Build a quotation from an enquiry or create one directly for a customer." actionLabel="New quotation" actionTo="/admin/quotations/new" icon={FileText} />
      ) : (
        <>
          {mode === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="hidden grid-cols-[1.1fr_1.4fr_1fr_0.7fr_0.7fr_0.4fr] gap-3 border-b border-line bg-canvas px-5 py-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted lg:grid"><span>Reference</span><span>Proposal</span><span>Customer</span><span>Total</span><span>Status</span><span /></div>
              {query.data.items.map((quotation) => (
                <Link key={quotation.id} to={`/admin/quotations/${quotation.id}`} className="grid gap-2 border-b border-line px-5 py-3.5 transition last:border-0 hover:bg-canvas lg:grid-cols-[1.1fr_1.4fr_1fr_0.7fr_0.7fr_0.4fr] lg:items-center lg:gap-3">
                  <div><p className="text-[10px] font-bold">{quotation.reference}</p><p className="mt-0.5 text-[9px] text-muted">Valid {formatDate(quotation.validUntil)}</p></div>
                  <div><p className="text-[11px] font-semibold">{quotation.title}</p><p className="mt-0.5 text-[9px] text-muted">{quotation._count.items} items{quotation.enquiry ? ` · ${quotation.enquiry.reference}` : ""}</p></div>
                  <p className="text-[10px] text-muted">{quotation.customer ? `${quotation.customer.firstName} ${quotation.customer.lastName}` : quotation.enquiry?.name ?? "No customer linked"}</p>
                  <p className="text-[11px] font-bold tabular">{formatNaira(quotation.total)}</p>
                  <StatusBadge status={quotation.status} />
                  <ArrowUpRight className="hidden h-3.5 w-3.5 justify-self-end text-muted/40 lg:block" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {query.data.items.map((quotation) => (
                <Link key={quotation.id} to={`/admin/quotations/${quotation.id}`} className="rounded-2xl border border-line bg-white p-5 transition hover:border-brand-900/25">
                  <div className="flex items-start justify-between gap-2"><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{quotation.reference}</p><StatusBadge status={quotation.status} /></div>
                  <h2 className="mt-2 font-display text-base font-semibold tracking-tight">{quotation.title}</h2>
                  <p className="mt-1 text-[10px] text-muted">{quotation.customer ? `${quotation.customer.firstName} ${quotation.customer.lastName}` : quotation.enquiry?.name ?? "No customer linked"}</p>
                  <p className="mt-2 text-sm font-bold tabular">{formatNaira(quotation.total)}</p>
                  <p className="mt-1 text-[9px] text-muted">Valid {formatDate(quotation.validUntil)} · {quotation._count.items} items</p>
                </Link>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={QUOTATION_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminQuotationBuilderPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const [searchParams] = useSearchParams();
  const enquiryId = searchParams.get("enquiryId");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<QuoteItem[]>([{ description: "Hybrid inverter", category: "Inverter", quantity: 1, unitPrice: 0 }]);
  const [form, setForm] = useState({ title: "", validUntil: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0]!, discount: 0, taxRate: 0, paymentTerms: "50% deposit, 40% on delivery, 10% after commissioning.", notes: "", customerId: "" });
  const [selectedProduct, setSelectedProduct] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const quotation = useQuery({ queryKey: ["admin-quotation", id], queryFn: () => apiGet<QuotationDetail>(`/admin/quotations/${id}`), enabled: editing });
  const enquiry = useQuery({ queryKey: ["admin-enquiry", enquiryId], queryFn: () => apiGet<{ id: string; reference: string; name: string; email: string; phone: string; city: string; state: string; propertyType: string; budget: number | null; userId: string | null }>(`/admin/enquiries/${enquiryId}`), enabled: Boolean(enquiryId) });
  const products = useQuery({ queryKey: ["admin-products", "all"], queryFn: () => apiGet<{ items: Product[] }>("/admin/products?limit=100") });
  const customers = useQuery({ queryKey: ["admin-customers", "all"], queryFn: () => apiGet<{ items: Customer[] }>("/admin/customers?limit=100") });

  useEffect(() => {
    if (loaded) return;
    if (editing && quotation.data) {
      const quote = quotation.data;
      setForm({ title: quote.title, validUntil: quote.validUntil.split("T")[0]!, discount: quote.discount, taxRate: quote.taxRate, paymentTerms: quote.paymentTerms, notes: quote.notes ?? "", customerId: quote.customer?.id ?? "" });
      setItems(quote.items.map((item) => ({ id: item.id, productId: item.productId, description: item.description, category: item.category, quantity: item.quantity, unitPrice: item.unitPrice })));
      setLoaded(true);
    } else if (!editing && enquiry.data) {
      setForm((current) => ({ ...current, title: `${enquiry.data!.propertyType.toLowerCase()} solar proposal — ${enquiry.data!.city}`, customerId: enquiry.data!.userId ?? "" }));
      setLoaded(true);
    }
  }, [editing, quotation.data, enquiry.data, loaded]);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), [items]);
  const taxAmount = Math.max(0, subtotal - form.discount) * (form.taxRate / 100);
  const total = Math.max(0, subtotal - form.discount) + taxAmount;
  const currency = (value: number) => formatNaira(value);

  const updateItem = (index: number, patch: Partial<QuoteItem>) => setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  const addCatalogProduct = () => {
    const product = products.data?.items.find((item) => item.id === selectedProduct);
    if (!product) return;
    setItems((current) => [...current, { productId: product.id, description: product.name, category: product.category, quantity: 1, unitPrice: product.price }]);
    setSelectedProduct("");
  };

  const save = async (sendNow = false) => {
    setError(null);
    if (!form.title.trim()) { setError("Add a quotation title."); return; }
    if (!items.length || items.some((item) => !item.description.trim())) { setError("Every line needs a description."); return; }
    setSaving(true);
    const payload = {
      title: form.title,
      validUntil: new Date(`${form.validUntil}T23:59:59`).toISOString(),
      discount: form.discount,
      taxRate: form.taxRate,
      paymentTerms: form.paymentTerms,
      notes: form.notes,
      customerId: form.customerId || null,
      enquiryId: enquiryId || null,
      items: items.map((item) => ({ productId: item.productId || null, description: item.description, category: item.category, quantity: item.quantity, unitPrice: item.unitPrice })),
    };
    try {
      let quotationId = id;
      if (editing) {
        await apiPatch(`/admin/quotations/${id}`, payload);
      } else {
        const created = await apiPost<{ id: string }>("/admin/quotations", payload);
        quotationId = created.id;
      }
      if (sendNow && quotationId) {
        await apiPost(`/admin/quotations/${quotationId}/send`);
        toast.success("Quotation saved and sent.");
      } else {
        toast.success(editing ? "Quotation updated." : "Quotation saved as a draft.");
      }
      queryClient.invalidateQueries({ queryKey: ["admin-quotations"] });
      navigate(`/admin/quotations/${quotationId}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (editing && quotation.isLoading) return <Skeleton className="h-96" />;
  if (editing && quotation.isError) return <ErrorState onRetry={() => quotation.refetch()} />;

  return (
    <div>
      <Link to="/admin/quotations" className="mb-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Quotations</Link>
      <DashboardPageHeader
        eyebrow={editing ? quotation.data?.reference ?? "Quotation" : "New quotation"}
        title={editing ? "Edit quotation" : "Build a quotation"}
        description={enquiry.data ? `From enquiry ${enquiry.data.reference} · ${enquiry.data.name} · ${enquiry.data.city}, ${enquiry.data.state}` : "Add equipment and services, set terms, then save a draft or send it."}
        actions={<><Button variant="secondary" size="sm" loading={saving} onClick={() => void save(false)}>Save draft</Button><Button size="sm" loading={saving} onClick={() => void save(true)}><Send className="h-3.5 w-3.5" /> Save & send</Button></>}
      />
      {enquiry.data ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-900/10 bg-sun-500/10 px-4 py-3">
          <div><p className="text-[10px] font-bold">{enquiry.data.name}</p><p className="mt-0.5 text-[9px] text-muted">{enquiry.data.email} · {enquiry.data.phone}{enquiry.data.budget ? ` · Budget ${formatNaira(enquiry.data.budget)}` : ""}</p></div>
          <Link to={`/admin/enquiries/${enquiry.data.id}`} className="text-[9px] font-bold text-brand-800">View enquiry →</Link>
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          <SectionCard title="Proposal">
            <div className="grid gap-4">
              <Field label="Title" htmlFor="quote-title"><Input id="quote-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. 8 kW hybrid residential proposal" /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Customer" htmlFor="quote-customer" hint="Choose a registered customer so the quote shows in their account.">
                  <Select id="quote-customer" value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}>
                    <option value="">{enquiry.data ? "Enquiry has no customer account yet" : "Select a customer"}</option>
                    {customers.data?.items.map((customer) => <option key={customer.id} value={customer.id}>{customer.firstName} {customer.lastName} · {customer.email}</option>)}
                  </Select>
                </Field>
                <Field label="Valid until" htmlFor="quote-valid"><Input id="quote-valid" type="date" value={form.validUntil} onChange={(event) => setForm({ ...form, validUntil: event.target.value })} /></Field>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Line items" action={<span className="text-[10px] text-muted">{items.length} lines</span>}>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
              <Select value={selectedProduct} onChange={(event) => setSelectedProduct(event.target.value)} className="h-9 text-xs"><option value="">Choose from our products…</option>{products.data?.items.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatNaira(product.price)}</option>)}</Select>
              <Button type="button" variant="secondary" size="sm" className="shrink-0" onClick={addCatalogProduct} disabled={!selectedProduct}><Plus className="h-3.5 w-3.5" /> Add</Button>
            </div>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="rounded-xl border border-line bg-canvas p-3">
                  <div className="flex items-start gap-2">
                    <Input value={item.description} onChange={(event) => updateItem(index, { description: event.target.value })} placeholder="Description" className="h-9 flex-1 text-xs" />
                    <button type="button" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted/50 hover:bg-red-50 hover:text-red-600" aria-label="Remove line"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="mt-2 grid grid-cols-[1fr_70px_90px_90px] gap-2">
                    <Input value={item.category} onChange={(event) => updateItem(index, { category: event.target.value })} placeholder="Category" className="h-8 text-[10px]" />
                    <Input type="number" min={0.01} step={0.01} value={item.quantity} onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })} className="h-8 text-[10px] tabular" aria-label="Quantity" />
                    <Input type="number" min={0} step={1000} value={item.unitPrice} onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) })} className="h-8 text-[10px] tabular" aria-label="Unit price" />
                    <div className="flex h-8 items-center justify-end rounded-lg border border-line bg-white px-2 text-[10px] font-bold tabular">{formatNaira(item.quantity * item.unitPrice, true)}</div>
                  </div>
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setItems((current) => [...current, { description: "", category: "Equipment", quantity: 1, unitPrice: 0 }])}><Plus className="h-3.5 w-3.5" /> Add custom line</Button>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Totals">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs"><span className="text-muted">Subtotal</span><span className="font-semibold tabular">{formatNaira(subtotal)}</span></div>
              <div><Label htmlFor="quote-discount">Discount</Label><Input id="quote-discount" type="number" min={0} value={form.discount} onChange={(event) => setForm({ ...form, discount: Number(event.target.value) })} className="h-9 text-xs tabular" /></div>
              <div><Label htmlFor="quote-tax">Tax rate (%)</Label><Input id="quote-tax" type="number" min={0} max={30} value={form.taxRate} onChange={(event) => setForm({ ...form, taxRate: Number(event.target.value) })} className="h-9 text-xs tabular" /></div>
              {taxAmount ? <div className="flex items-center justify-between text-xs"><span className="text-muted">Tax</span><span className="font-semibold tabular">{formatNaira(taxAmount)}</span></div> : null}
              <div className="flex items-center justify-between border-t border-line pt-3"><span className="text-xs font-bold">Total</span><span className="font-display text-xl font-semibold tabular">{formatNaira(total)}</span></div>
            </div>
          </SectionCard>
          <SectionCard title="Terms and notes">
            <Field label="Payment terms" htmlFor="quote-terms"><Textarea id="quote-terms" rows={4} value={form.paymentTerms} onChange={(event) => setForm({ ...form, paymentTerms: event.target.value })} /></Field>
            <Field label="Notes" htmlFor="quote-notes"><Textarea id="quote-notes" rows={4} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Assumptions, exclusions, validity notes…" /></Field>
          </SectionCard>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-[10px] text-red-700">{error}</p> : null}
          <p className="text-[9px] leading-4 text-muted">We email the customer a private link. When the customer accepts, we create a project and a deposit invoice if the customer has an account.</p>
        </div>
      </div>
    </div>
  );
}

export function AdminQuotationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["admin-quotation", id], queryFn: () => apiGet<QuotationDetail>(`/admin/quotations/${id}`), enabled: Boolean(id) });

  const action = useMutation({
    mutationFn: async ({ path, body }: { path: string; body?: unknown }) => apiPost(`/admin/quotations/${id}/${path}`, body),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-quotation", id] }); queryClient.invalidateQueries({ queryKey: ["admin-quotations"] }); toast.success("Quotation updated."); },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  if (query.isLoading) return <Skeleton className="h-96" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const quote = query.data;
  const canSend = quote.status === "DRAFT" || quote.status === "SENT";
  const publicUrl = `${window.location.origin}/quote/${quote.publicToken}`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
    toast.success("Quotation link copied. Share it with your customer.");
  };

  return (
    <div>
      <Link to="/admin/quotations" className="mb-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Quotations</Link>
      <DashboardPageHeader
        eyebrow={quote.reference}
        title={quote.title}
        description={`${quote.customer ? `${quote.customer.firstName} ${quote.customer.lastName}` : quote.enquiry?.name ?? "No customer"} · valid until ${formatDate(quote.validUntil)}`}
        actions={<><StatusBadge status={quote.status} />{canSend ? <Link to={`/admin/quotations/${quote.id}/edit`}><Button variant="secondary" size="sm"><FileText className="h-3.5 w-3.5" /> Edit</Button></Link> : null}</>}
      />
      {error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-[10px] text-red-700">{error}</p> : null}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <SectionCard noPadding>
            <div className="divide-y divide-line">
              {quote.items.map((item) => <div key={item.id} className="flex items-start justify-between gap-4 px-5 py-3"><div><p className="text-[11px] font-semibold">{item.description}</p><p className="mt-0.5 text-[9px] text-muted">{item.category} · {item.quantity} × {formatNaira(item.unitPrice)}</p></div><p className="text-[11px] font-bold tabular">{formatNaira(item.total)}</p></div>)}
            </div>
            <div className="bg-canvas px-5 py-4"><div className="ml-auto max-w-xs"><DataRow label="Subtotal" value={formatNaira(quote.subtotal)} />{quote.discount ? <DataRow label="Discount" value={`−${formatNaira(quote.discount)}`} /> : null}{quote.taxAmount ? <DataRow label="Tax" value={formatNaira(quote.taxAmount)} /> : null}<div className="flex justify-between border-t border-line pt-2.5 text-sm"><span className="font-bold">Total</span><span className="font-bold tabular">{formatNaira(quote.total)}</span></div></div></div>
          </SectionCard>
          <SectionCard title="Payment terms and notes"><p className="text-[11px] leading-6 text-muted">{quote.paymentTerms}</p>{quote.notes ? <p className="mt-3 whitespace-pre-line border-t border-line pt-3 text-[11px] leading-6 text-muted">{quote.notes}</p> : null}</SectionCard>
        </div>
        <div className="space-y-4">
          <SectionCard title="Actions">
            <div className="space-y-2">
              {canSend ? <Button className="w-full" size="sm" loading={action.isPending} onClick={() => action.mutate({ path: "send" })}><Send className="h-3.5 w-3.5" /> {quote.sentAt ? "Resend" : "Send"} quotation</Button> : null}
              {quote.status === "SENT" || quote.status === "DRAFT" ? (
                <>
                  <Button variant="secondary" className="w-full" size="sm" loading={action.isPending} onClick={() => action.mutate({ path: "accept" })}><Check className="h-3.5 w-3.5" /> Mark accepted</Button>
                  <Button variant="secondary" className="w-full" size="sm" loading={action.isPending} onClick={() => action.mutate({ path: "reject" })}>Mark rejected</Button>
                </>
              ) : null}
              {quote.status === "ACCEPTED" && quote.project ? <Link to={`/admin/projects/${quote.project.id}`}><Button className="w-full" size="sm">Open project <ArrowRight className="h-3.5 w-3.5" /></Button></Link> : quote.status === "ACCEPTED" ? <Button className="w-full" size="sm" loading={action.isPending} onClick={() => action.mutate({ path: "convert-project" })}>Create project</Button> : null}
              <Button variant="secondary" className="w-full" size="sm" onClick={() => void copyLink()}><Copy className="h-3.5 w-3.5" /> Copy secure link</Button>
              <a href={`${import.meta.env.VITE_API_URL || "/api"}/documents/quotations/${quote.publicToken}.pdf`} target="_blank" rel="noreferrer"><Button variant="secondary" className="w-full" size="sm"><Download className="h-3.5 w-3.5" /> Download PDF</Button></a>
            </div>
          </SectionCard>
          <SectionCard title="Customer">
            {quote.customer ? <><DataRow label="Name" value={`${quote.customer.firstName} ${quote.customer.lastName}`} /><DataRow label="Email" value={quote.customer.email} /><DataRow label="Phone" value={quote.customer.phone} /></> : quote.enquiry ? <><DataRow label="Enquiry" value={quote.enquiry.reference} /><DataRow label="Name" value={quote.enquiry.name} /><DataRow label="Email" value={quote.enquiry.email} /><DataRow label="Phone" value={quote.enquiry.phone} /><p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-[9px] leading-4 text-amber-800">Create a customer account from this enquiry first. Then you can create a project and a deposit invoice.</p></> : <p className="text-[10px] text-muted">No customer linked.</p>}
          </SectionCard>
          {quote.project ? <SectionCard title="Project"><Link to={`/admin/projects/${quote.project.id}`} className="text-[11px] font-bold text-brand-700">{quote.project.reference} →</Link></SectionCard> : null}
        </div>
      </div>
    </div>
  );
}
