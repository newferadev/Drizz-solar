import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Download, FileText, MapPin, MessageCircle, ReceiptText, Sun, Zap } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { apiGet, apiPost, apiErrorMessage } from "@/lib/api";
import { whatsappLink } from "@/lib/content";
import { toast } from "sonner";

interface Enquiry {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  propertyType: string;
  status: string;
  priority: string;
  budget: number | null;
  energyRequirements: string | null;
  createdAt: string;
  preferredInspectionDate: string | null;
  calculation: { id: string; result: { systemConfiguration?: string; estimatedCost?: { low: number; high: number } } } | null;
  quotations: Array<{ id: string; reference: string; status: string }>;
}

interface QuotationSummary {
  id: string;
  reference: string;
  title: string;
  status: string;
  total: number;
  validUntil: string;
  createdAt: string;
  acceptedAt: string | null;
  project: { id: string; reference: string } | null;
  _count?: { items: number };
}

interface QuotationDetail extends QuotationSummary {
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  paymentTerms: string;
  notes: string | null;
  publicToken: string;
  items: Array<{ id: string; description: string; category: string; quantity: number; unitPrice: number; total: number }>;
}

const API_BASE = import.meta.env.VITE_API_URL || "/api";

export function PortalEnquiriesPage() {
  const query = useQuery({ queryKey: ["portal-enquiries"], queryFn: () => apiGet<Enquiry[]>("/customer/enquiries") });
  const [mode, setMode] = useViewMode("portal-enquiries", "list");
  const pager = usePagination(query.data, 6);
  return (
    <div>
      <DashboardPageHeader
        eyebrow="Sales"
        title="My enquiries"
        description="Every request you send us, with the calculator estimate attached where available."
        actions={<><ViewToggle mode={mode} onChange={setMode} /><Link to="/calculator"><Button size="sm">New calculation</Button></Link></>}
      />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No enquiries yet" description="Use the solar calculator to size a system and send a quotation request. Your reference will appear here." actionLabel="Open calculator" actionTo="/calculator" icon={FileText} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "space-y-3"}>
          {pager.pageItems.map((enquiry) => (
            <div key={enquiry.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-base font-semibold tracking-tight">{enquiry.reference}</p>
                    <StatusBadge status={enquiry.status} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted"><MapPin className="h-3 w-3" /> {enquiry.city}, {enquiry.state} · {enquiry.propertyType.toLowerCase()} · {formatDate(enquiry.createdAt)}</p>
                </div>
                {enquiry.budget ? <p className="text-xs font-bold tabular">{formatNaira(enquiry.budget)} budget</p> : null}
              </div>
              {enquiry.energyRequirements ? <p className="mt-3 text-[11px] leading-5 text-muted">{enquiry.energyRequirements}</p> : null}
              {enquiry.calculation?.result ? (
                <div className="mt-4 grid gap-2 rounded-xl bg-canvas p-3 sm:grid-cols-3">
                  <div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">System size</p><p className="mt-1 text-[10px] font-semibold">{enquiry.calculation.result.systemConfiguration ?? "Saved calculation"}</p></div>
                  <div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Price range</p><p className="mt-1 text-[10px] font-semibold">{enquiry.calculation.result.estimatedCost ? `${formatNaira(enquiry.calculation.result.estimatedCost.low, true)} – ${formatNaira(enquiry.calculation.result.estimatedCost.high, true)}` : "—"}</p></div>
                  <div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Quotations</p><p className="mt-1 text-[10px] font-semibold">{enquiry.quotations.length} received</p></div>
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={whatsappLink(`Hello Drizz Solar, I want to follow up on enquiry ${enquiry.reference}.`)} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm"><MessageCircle className="h-3.5 w-3.5" /> Follow up</Button></a>
                {enquiry.quotations[0] ? <Link to={`/portal/quotations/${enquiry.quotations[0].id}`}><Button size="sm">View quotation <ArrowRight className="h-3.5 w-3.5" /></Button></Link> : null}
              </div>
            </div>
          ))}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}

export function PortalQuotationsPage() {
  const query = useQuery({ queryKey: ["portal-quotations"], queryFn: () => apiGet<QuotationSummary[]>("/customer/quotations") });
  const [mode, setMode] = useViewMode("portal-quotations", "grid");
  const pager = usePagination(query.data, 6);
  return (
    <div>
      <DashboardPageHeader eyebrow="Sales" title="Quotations" description="Review proposals, accept a scope or download the PDF." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No quotations yet" description="After our team reviews your requirement, your proposal will appear here and a notification will be sent." actionLabel="Request a quote" actionTo="/contact" icon={FileText} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "space-y-3"}>
          {pager.pageItems.map((quotation) => (
            <div key={quotation.id} className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:border-brand-900/25">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{quotation.reference}</p>
                  <h2 className="mt-1.5 font-display text-lg font-semibold tracking-tight">{quotation.title}</h2>
                </div>
                <StatusBadge status={quotation.status} />
              </div>
              <div className="mt-4 flex items-end justify-between gap-4 border-t border-line pt-4">
                <div>
                  <p className="text-[9px] text-muted">Total</p>
                  <p className="font-display text-xl font-semibold tabular">{formatNaira(quotation.total)}</p>
                  <p className="mt-1 text-[9px] text-muted">Valid until {formatDate(quotation.validUntil)}</p>
                </div>
                <Link to={`/portal/quotations/${quotation.id}`}><Button variant="secondary" size="sm">Review <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
              </div>
              {quotation.project ? <Link to={`/portal/projects/${quotation.project.id}`} className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-brand-700">View installation <ArrowRight className="h-3 w-3" /></Link> : null}
            </div>
          ))}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}

export function PortalQuotationDetailPage() {
  const { id } = useParams();
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["portal-quotation", id], queryFn: () => apiGet<QuotationDetail>(`/customer/quotations/${id}`), enabled: Boolean(id) });
  const accept = useMutation({
    mutationFn: () => apiPost(`/customer/quotations/${id}/accept`),
    onSuccess: () => { toast.success("Quotation accepted. Your deposit invoice is ready."); query.refetch(); },
    onError: (err) => setError(apiErrorMessage(err)),
  });
  const reject = useMutation({
    mutationFn: () => apiPost(`/customer/quotations/${id}/reject`, { note: "Declined from customer portal" }),
    onSuccess: () => { toast.success("Quotation declined."); query.refetch(); },
    onError: (err) => setError(apiErrorMessage(err)),
  });
  const pay = useMutation({
    mutationFn: () => apiPost<{ authorizationUrl: string }>("/payments/initialize", { purpose: "DEPOSIT", quotationId: id }),
    onSuccess: (data) => { window.location.assign(data.authorizationUrl); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (query.isLoading) return <Skeleton className="h-96" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const quote = query.data;
  const open = ["SENT", "DRAFT"].includes(quote.status);
  const accepted = quote.status === "ACCEPTED";

  return (
    <div>
      <DashboardPageHeader
        eyebrow={`Quotation ${quote.reference}`}
        title={quote.title}
        description={`${quote.items.length} line items · valid until ${formatDate(quote.validUntil)}`}
        actions={<><a href={`${API_BASE}/documents/quotations/${quote.publicToken}.pdf`} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm"><Download className="h-3.5 w-3.5" /> PDF</Button></a><StatusBadge status={quote.status} /></>}
      />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <SectionCard noPadding>
          <div className="divide-y divide-line">
            {quote.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-5 px-5 py-4">
                <div><p className="text-xs font-semibold">{item.description}</p><p className="mt-1 text-[10px] text-muted">{item.category} · {item.quantity} × {formatNaira(item.unitPrice)}</p></div>
                <p className="shrink-0 text-xs font-bold tabular">{formatNaira(item.total)}</p>
              </div>
            ))}
          </div>
          <div className="bg-canvas px-5 py-4">
            <div className="ml-auto max-w-xs">
              <DataRow label="Subtotal" value={formatNaira(quote.subtotal)} />
              {quote.discount ? <DataRow label="Discount" value={`−${formatNaira(quote.discount)}`} /> : null}
              {quote.taxAmount ? <DataRow label="Tax" value={formatNaira(quote.taxAmount)} /> : null}
              <div className="flex justify-between border-t border-line pt-2.5 text-sm"><span className="font-bold">Total</span><span className="font-bold tabular">{formatNaira(quote.total)}</span></div>
            </div>
          </div>
        </SectionCard>
        <div className="space-y-4">
          <SectionCard title="Terms and notes">
            <p className="text-[11px] leading-6 text-muted">{quote.paymentTerms}</p>
            {quote.notes ? <p className="mt-3 whitespace-pre-line border-t border-line pt-3 text-[11px] leading-6 text-muted">{quote.notes}</p> : null}
          </SectionCard>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-[11px] text-red-700">{error}</p> : null}
          {open ? (
            <SectionCard title="Your decision">
              <div className="space-y-2">
                <Button className="w-full" loading={accept.isPending} onClick={() => accept.mutate()}>Accept quotation</Button>
                <Button variant="secondary" className="w-full" loading={reject.isPending} onClick={() => reject.mutate()}>Decline</Button>
              </div>
              <p className="mt-3 text-[9px] leading-4 text-muted">Acceptance confirms the scope and payment terms. Final equipment is confirmed after site assessment.</p>
            </SectionCard>
          ) : null}
          {accepted ? (
            <SectionCard title="Deposit">
              <p className="text-[11px] leading-6 text-muted">A 50% deposit starts procurement and scheduling. You can also download the invoice.</p>
              <Button className="mt-3 w-full" loading={pay.isPending} onClick={() => pay.mutate()}>Pay deposit online <ArrowRight className="h-3.5 w-3.5" /></Button>
              <Link to="/portal/invoices" className="mt-2 block"><Button variant="secondary" className="w-full" size="sm"><ReceiptText className="h-3.5 w-3.5" /> View invoices</Button></Link>
            </SectionCard>
          ) : null}
          <a href={whatsappLink(`Hello Drizz Solar, I have a question about quotation ${quote.reference}.`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[11px] font-bold text-brand-800"><MessageCircle className="h-3.5 w-3.5" /> Ask a question</a>
        </div>
      </div>
    </div>
  );
}

export function PortalProjectsPage() {
  const query = useQuery({
    queryKey: ["portal-projects"],
    queryFn: () => apiGet<Array<{ id: string; reference: string; title: string; status: string; progress: number; capacityKw: number | null; address: string; startDate: string | null; milestones: Array<{ status: string }> }>>("/customer/projects"),
  });
  const [mode, setMode] = useViewMode("portal-projects", "grid");
  const pager = usePagination(query.data, 6);
  return (
    <div>
      <DashboardPageHeader eyebrow="Delivery" title="Installations" description="See your installation progress, equipment and handover records." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No installation yet" description="When you accept a quotation and the deposit is confirmed, your project appears here with milestones and updates." actionLabel="View quotations" actionTo="/portal/quotations" icon={Sun} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "space-y-3"}>
          {pager.pageItems.map((project) => (
            <Link key={project.id} to={`/portal/projects/${project.id}`} className="group rounded-2xl border border-line bg-white p-5 transition hover:border-brand-900/25">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{project.reference}</p><h2 className="mt-1.5 font-display text-lg font-semibold tracking-tight">{project.title}</h2></div>
                <StatusBadge status={project.status} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted"><MapPin className="h-3 w-3" /> {project.address}</p>
              <div className="mt-5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand-800" style={{ width: `${project.progress}%` }} /></div>
                <span className="text-[10px] font-bold tabular">{project.progress}%</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-[10px] text-muted">
                <span>{project.milestones.filter((item) => item.status === "COMPLETED").length}/{project.milestones.length} milestones</span>
                <span className="flex items-center gap-1 font-bold text-brand-700">Open <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" /></span>
              </div>
            </Link>
          ))}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}

export function PortalProjectDetailPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ["portal-project", id],
    queryFn: () => apiGet<{
      id: string; reference: string; title: string; status: string; progress: number; capacityKw: number | null; address: string; startDate: string | null; completionDate: string | null; notes: string | null;
      milestones: Array<{ id: string; name: string; description: string | null; status: string; dueDate: string | null; completedAt: string | null }>;
      equipment: Array<{ id: string; name: string; model: string | null; serialNumber: string | null; quantity: number }>;
      images: Array<{ id: string; url: string; caption: string | null }>;
      invoices: Array<{ id: string; number: string; total: number; amountPaid: number; status: string }>;
      warranties: Array<{ id: string; equipmentName: string; expiresAt: string }>;
      customerSignedOffAt: string | null;
    }>(`/customer/projects/${id}`),
    enabled: Boolean(id),
  });
  if (query.isLoading) return <Skeleton className="h-96" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const project = query.data;
  return (
    <div>
      <DashboardPageHeader
        eyebrow={project.reference}
        title={project.title}
        description={`${project.address}${project.capacityKw ? ` · ${project.capacityKw} kW` : ""}`}
        actions={<StatusBadge status={project.status} />}
      />
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          <SectionCard title="Installation progress">
            <div className="mb-5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand-800" style={{ width: `${project.progress}%` }} /></div>
              <span className="text-xs font-bold tabular">{project.progress}%</span>
            </div>
            <div className="space-y-3">
              {project.milestones.map((milestone, index) => (
                <div key={milestone.id} className="flex gap-3 rounded-xl border border-line p-3">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold ${milestone.status === "COMPLETED" ? "border-brand-900 bg-brand-900 text-sun-500" : "border-line bg-canvas text-muted"}`}>{milestone.status === "COMPLETED" ? "✓" : index + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2"><p className={`text-xs font-semibold ${milestone.status === "PENDING" ? "text-muted" : ""}`}>{milestone.name}</p><StatusBadge status={milestone.status} /></div>
                    {milestone.description ? <p className="mt-1 text-[10px] leading-5 text-muted">{milestone.description}</p> : null}
                    {milestone.completedAt ? <p className="mt-1 text-[9px] text-muted">Completed {formatDate(milestone.completedAt)}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
          {project.images.length ? (
            <SectionCard title="Site progress photos">
              <div className="grid gap-2 sm:grid-cols-2">
                {project.images.map((image) => <figure key={image.id}><img src={image.url} alt={image.caption ?? project.title} className="aspect-[4/3] w-full rounded-xl object-cover" loading="lazy" /><figcaption className="mt-1 text-[9px] text-muted">{image.caption}</figcaption></figure>)}
              </div>
            </SectionCard>
          ) : null}
          {project.notes ? <SectionCard title="Notes from the team"><p className="text-xs leading-6 text-muted">{project.notes}</p></SectionCard> : null}
        </div>
        <div className="space-y-4">
          <SectionCard title="Project details">
            <DataRow label="Reference" value={project.reference} />
            <DataRow label="Start date" value={project.startDate ? formatDate(project.startDate) : "Not set"} />
            <DataRow label="Completion" value={project.completionDate ? formatDate(project.completionDate) : "In progress"} />
            <DataRow label="System" value={project.capacityKw ? `${project.capacityKw} kW` : "On file"} />
            <DataRow label="Sign-off" value={project.customerSignedOffAt ? formatDate(project.customerSignedOffAt) : "Pending"} />
          </SectionCard>
          <SectionCard title="Equipment on record">
            {project.equipment.length ? (
              <div className="space-y-3">
                {project.equipment.map((item) => (
                  <div key={item.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                    <p className="text-[11px] font-semibold">{item.quantity} × {item.name}</p>
                    <p className="mt-0.5 text-[9px] text-muted">{item.model ?? "Model on file"}{item.serialNumber ? ` · ${item.serialNumber}` : ""}</p>
                  </div>
                ))}
              </div>
            ) : <p className="text-[10px] text-muted">Equipment records are added at installation.</p>}
          </SectionCard>
          {project.invoices.length ? (
            <SectionCard title="Invoices">
              {project.invoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between border-b border-line py-2.5 text-[11px] last:border-0">
                  <span className="font-semibold">{invoice.number}</span>
                  <span className="text-muted">{formatNaira(Number(invoice.amountPaid))} / {formatNaira(invoice.total)}</span>
                  <StatusBadge status={invoice.status} />
                </div>
              ))}
              <Link to="/portal/invoices"><Button variant="secondary" size="sm" className="mt-3 w-full">View invoices</Button></Link>
            </SectionCard>
          ) : null}
          <a href={whatsappLink(`Hello Drizz Solar, I want to ask about project ${project.reference}.`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[11px] font-bold text-brand-800"><MessageCircle className="h-3.5 w-3.5" /> Ask about this project</a>
        </div>
      </div>
    </div>
  );
}
