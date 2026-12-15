import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, Calculator, FileText, Mail, MapPin, MessageCircle, Phone, Search, UserPlus } from "lucide-react";
import { formatDate, formatDateTime, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, useViewMode } from "@/components/ui/list-controls";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { whatsappLink } from "@/lib/content";
import { toast } from "sonner";

interface EnquiryListItem {
  id: string; reference: string; name: string; email: string; phone: string; city: string; state: string; status: string; priority: string; createdAt: string;
  budget: number | null; propertyType: string; assignedTo: { firstName: string; lastName: string } | null;
  _count: { quotations: number; inspections: number };
}

interface EnquiryDetail extends EnquiryListItem {
  userId: string | null;
  address: string;
  energyRequirements: string | null;
  notes: string | null;
  internalNotes: string | null;
  source: string;
  preferredInspectionDate: string | null;
  calculation: { id: string; backupHours: number; result: { systemConfiguration: string; dailyEnergyKwh: number; estimatedCost: { low: number; high: number }; warnings: string[] } } | null;
  quotations: Array<{ id: string; reference: string; title: string; status: string; total: number; validUntil: string }>;
  inspections: Array<{ id: string; reference: string; scheduledDate: string | null; timeSlot: string; status: string }>;
}

const statuses = ["NEW", "CONTACTED", "INSPECTION_SCHEDULED", "INSPECTED", "QUOTATION_SENT", "ACCEPTED", "REJECTED", "CLOSED"];
const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const ENQUIRY_PAGE_SIZE = 10;

export function AdminEnquiriesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-enquiries", "list");
  const query = useQuery({
    queryKey: ["admin-enquiries", search, status, priority, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(ENQUIRY_PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      if (status !== "ALL") params.set("status", status);
      if (priority !== "ALL") params.set("priority", priority);
      return apiGet<{ items: EnquiryListItem[]; total: number }>(`/admin/enquiries?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / ENQUIRY_PAGE_SIZE));

  return (
    <div>
      <DashboardPageHeader eyebrow="Sales" title="Enquiries" description="Every website, calculator and contact request. Respond quickly, then move the record forward." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search reference, name, email, phone or city" className="h-9 pl-9 text-xs" />
        </div>
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 text-xs sm:w-44">
          <option value="ALL">All statuses</option>
          {statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
        </Select>
        <Select value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }} className="h-9 text-xs sm:w-36">
          <option value="ALL">All priority</option>
          {priorities.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
      </div>

      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? (
        <EmptyState title="No enquiries match" description="Change the filters or wait for the next website enquiry." icon={FileText} />
      ) : (
        <>
          {mode === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="hidden grid-cols-[1.1fr_1.4fr_0.7fr_0.6fr_1fr_0.5fr] gap-3 border-b border-line bg-canvas px-5 py-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted lg:grid">
                <span>Reference</span><span>Customer</span><span>Location</span><span>Status</span><span>Received</span><span />
              </div>
              {query.data.items.map((enquiry) => (
                <Link key={enquiry.id} to={`/admin/enquiries/${enquiry.id}`} className="grid gap-2 border-b border-line px-5 py-3.5 transition last:border-0 hover:bg-canvas lg:grid-cols-[1.1fr_1.4fr_0.7fr_0.6fr_1fr_0.5fr] lg:items-center lg:gap-3">
                  <div><p className="text-[10px] font-bold">{enquiry.reference}</p><p className="mt-0.5 text-[9px] text-muted">{enquiry.priority.toLowerCase()} priority</p></div>
                  <div><p className="text-[11px] font-semibold">{enquiry.name}</p><p className="mt-0.5 text-[9px] text-muted">{enquiry.email}</p></div>
                  <p className="text-[10px] text-muted">{enquiry.city}, {enquiry.state}</p>
                  <StatusBadge status={enquiry.status} />
                  <div><p className="text-[10px] text-muted">{formatDate(enquiry.createdAt)}</p><p className="mt-0.5 text-[9px] text-muted">{enquiry._count.quotations} quote(s) · {enquiry._count.inspections} visit(s)</p></div>
                  <div className="flex justify-end"><ArrowUpRight className="h-3.5 w-3.5 text-muted/40" /></div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {query.data.items.map((enquiry) => (
                <Link key={enquiry.id} to={`/admin/enquiries/${enquiry.id}`} className="rounded-2xl border border-line bg-white p-5 transition hover:border-brand-900/25">
                  <div className="flex items-start justify-between gap-2"><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{enquiry.reference}</p><StatusBadge status={enquiry.status} /></div>
                  <h2 className="mt-2 font-display text-base font-semibold tracking-tight">{enquiry.name}</h2>
                  <p className="mt-1 text-[10px] text-muted">{enquiry.email}</p>
                  <p className="mt-1 text-[10px] text-muted">{enquiry.city}, {enquiry.state}</p>
                  <p className="mt-2 text-[9px] text-muted">{formatDate(enquiry.createdAt)} · {enquiry._count.quotations} quote(s) · {enquiry._count.inspections} visit(s)</p>
                </Link>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={ENQUIRY_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminEnquiryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["admin-enquiry", id], queryFn: () => apiGet<EnquiryDetail>(`/admin/enquiries/${id}`), enabled: Boolean(id) });

  const update = useMutation({
    mutationFn: (payload: Record<string, unknown>) => apiPatch(`/admin/enquiries/${id}`, payload),
    onSuccess: () => { toast.success("Enquiry updated."); queryClient.invalidateQueries({ queryKey: ["admin-enquiry", id] }); queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] }); },
    onError: (err) => setError(apiErrorMessage(err)),
  });
  const convert = useMutation({
    mutationFn: () => apiPost<{ userId: string; temporaryPassword?: string; existing?: boolean }>(`/admin/enquiries/${id}/convert-customer`),
    onSuccess: (data) => {
      if (data.temporaryPassword) {
        toast.success("Customer account created.", { description: `Temporary password: ${data.temporaryPassword}. Share it with the customer in a safe way.` });
      } else toast.success("Enquiry linked to an existing customer.");
      queryClient.invalidateQueries({ queryKey: ["admin-enquiry", id] });
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (query.isLoading) return <Skeleton className="h-96" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  const enquiry = query.data;
  const result = enquiry.calculation?.result;

  return (
    <div>
      <Link to="/admin/enquiries" className="mb-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> All enquiries</Link>
      <DashboardPageHeader
        eyebrow={`${enquiry.reference} · ${enquiry.source}`}
        title={enquiry.name}
        description={`${enquiry.propertyType.toLowerCase()} · ${enquiry.city}, ${enquiry.state} · received ${formatDateTime(enquiry.createdAt)}`}
        actions={<><StatusBadge status={enquiry.status} /><a href={whatsappLink(`Hello ${enquiry.name}, this is Drizz Solar following up on enquiry ${enquiry.reference}.`)} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</Button></a><Link to={`/admin/quotations/new?enquiryId=${enquiry.id}`}><Button size="sm"><FileText className="h-3.5 w-3.5" /> Build quotation</Button></Link></>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <SectionCard title="Requirement">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Contact</p><div className="mt-2 space-y-1.5 text-[11px]"><a className="flex items-center gap-2 hover:text-brand-700" href={`tel:${enquiry.phone}`}><Phone className="h-3 w-3" />{enquiry.phone}</a><a className="flex items-center gap-2 hover:text-brand-700" href={`mailto:${enquiry.email}`}><Mail className="h-3 w-3" />{enquiry.email}</a><p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3 w-3 shrink-0" />{enquiry.address}</p></div></div>
              <div><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Preferences</p><div className="mt-2"><DataRow label="Budget" value={enquiry.budget ? formatNaira(enquiry.budget) : "Not stated"} /><DataRow label="Inspection" value={enquiry.preferredInspectionDate ? formatDate(enquiry.preferredInspectionDate) : "Not selected"} /><DataRow label="Assigned" value={enquiry.assignedTo ? `${enquiry.assignedTo.firstName} ${enquiry.assignedTo.lastName}` : "Unassigned"} /></div></div>
            </div>
            {enquiry.energyRequirements ? <div className="mt-4 rounded-xl bg-canvas p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Energy requirements</p><p className="mt-1.5 whitespace-pre-line text-[11px] leading-6 text-ink/75">{enquiry.energyRequirements}</p></div> : null}
            {enquiry.notes ? <div className="mt-3 rounded-xl border border-line p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Customer notes</p><p className="mt-1.5 whitespace-pre-line text-[11px] leading-6 text-ink/75">{enquiry.notes}</p></div> : null}
          </SectionCard>

          {enquiry.calculation && result ? (
            <SectionCard title="Calculator snapshot" description={`${enquiry.calculation.backupHours}h backup requirement`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-brand-900 p-3 text-white"><p className="text-[8px] font-bold uppercase tracking-wider text-sun-500">Configuration</p><p className="mt-1.5 text-[10px] font-semibold leading-5">{result.systemConfiguration}</p></div>
                <div className="rounded-xl border border-line p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Daily energy</p><p className="mt-1.5 font-display text-lg font-semibold tabular">{result.dailyEnergyKwh} kWh</p></div>
                <div className="rounded-xl border border-line p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Preliminary band</p><p className="mt-1.5 text-[10px] font-semibold">{formatNaira(result.estimatedCost.low, true)} – {formatNaira(result.estimatedCost.high, true)}</p></div>
              </div>
              {result.warnings?.length ? <div className="mt-3 rounded-lg bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">{result.warnings.join(" ")}</div> : null}
            </SectionCard>
          ) : null}

          <SectionCard title="Quotations" action={<Link to={`/admin/quotations/new?enquiryId=${enquiry.id}`} className="text-[10px] font-bold text-brand-700">Create new</Link>}>
            {enquiry.quotations.length ? <div className="space-y-2">{enquiry.quotations.map((quotation) => <Link key={quotation.id} to={`/admin/quotations/${quotation.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 transition hover:bg-canvas"><div><p className="text-[10px] font-bold">{quotation.reference}</p><p className="mt-0.5 text-[9px] text-muted">{quotation.title}</p></div><div className="flex items-center gap-2"><span className="text-[11px] font-bold tabular">{formatNaira(quotation.total)}</span><StatusBadge status={quotation.status} /></div></Link>)}</div> : <p className="text-[10px] text-muted">No quotation yet. Build one from the calculator or your site findings.</p>}
          </SectionCard>

          <SectionCard title="Inspections">
            {enquiry.inspections.length ? <div className="space-y-2">{enquiry.inspections.map((inspection) => <div key={inspection.id} className="flex items-center justify-between gap-3 border-b border-line pb-2 text-[10px] last:border-0 last:pb-0"><div><p className="font-semibold">{inspection.reference}</p><p className="mt-0.5 text-muted">{inspection.scheduledDate ? formatDate(inspection.scheduledDate) : "Date pending"} · {inspection.timeSlot}</p></div><StatusBadge status={inspection.status} /></div>)}</div> : <p className="text-[10px] text-muted">No inspection scheduled. Confirm a slot from the Inspections page after speaking with the customer.</p>}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Move this enquiry">
            <Field label="Status" htmlFor="enquiry-status"><Select id="enquiry-status" value={enquiry.status} onChange={(event) => update.mutate({ status: event.target.value })}>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select></Field>
            <Field label="Priority" htmlFor="enquiry-priority"><Select id="enquiry-priority" value={enquiry.priority} onChange={(event) => update.mutate({ priority: event.target.value })}>{priorities.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
            <Field label="Internal notes" htmlFor="enquiry-notes" hint="Only staff can see this.">
              <Textarea id="enquiry-notes" rows={5} value={notes ?? enquiry.internalNotes ?? ""} onChange={(event) => setNotes(event.target.value)} />
            </Field>
            <Button size="sm" className="w-full" loading={update.isPending} onClick={() => update.mutate({ internalNotes: notes ?? enquiry.internalNotes ?? "" })}>Save internal note</Button>
            {error ? <p className="mt-2 text-[10px] text-red-600">{error}</p> : null}
          </SectionCard>
          <SectionCard title="Customer record">
            <p className="text-[10px] leading-5 text-muted">Create a customer account from this enquiry so the customer can see quotations, track projects and pay online.</p>
            {enquiry.userId ? <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-[10px] font-semibold text-emerald-800">Linked to a customer account.</div> : <Button size="sm" variant="secondary" className="mt-3 w-full" loading={convert.isPending} onClick={() => convert.mutate()}><UserPlus className="h-3.5 w-3.5" /> Create customer account</Button>}
            {convert.data?.temporaryPassword ? <p className="mt-2 break-all rounded-lg bg-canvas p-2 text-[9px] text-muted">Temporary password: <strong>{convert.data.temporaryPassword}</strong>. Share it safely. We also sent the customer a link to set their own password.</p> : null}
          </SectionCard>
          <SectionCard title="Next actions">
            <div className="space-y-2">
              <Button variant="secondary" size="sm" className="w-full justify-start" onClick={() => navigate(`/admin/quotations/new?enquiryId=${enquiry.id}`)}><FileText className="h-3.5 w-3.5" /> Build a quotation</Button>
              <Link to="/admin/inspections"><Button variant="secondary" size="sm" className="w-full justify-start"><Calculator className="h-3.5 w-3.5" /> Manage inspections</Button></Link>
              <a href={`mailto:${enquiry.email}?subject=Your enquiry ${enquiry.reference}`}><Button variant="secondary" size="sm" className="w-full justify-start"><Mail className="h-3.5 w-3.5" /> Email customer</Button></a>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
