import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, Clock3, ExternalLink, LifeBuoy, MessageCircle, Plus, Send, ShieldCheck, Wrench } from "lucide-react";
import { formatDate, formatDateTime, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { CloudinaryUpload } from "@/components/upload/cloudinary-upload";
import { apiGet, apiPost, apiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { whatsappLink } from "@/lib/content";

interface Ticket {
  id: string;
  reference: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  attachments: string[];
  project: { title: string } | null;
  _count?: { messages: number };
}

interface TicketDetail extends Ticket {
  customerId: string;
  messages: Array<{ id: string; body: string; createdAt: string; attachments: string[]; authorId: string }>;
}

interface ProjectOption { id: string; title: string; reference: string }

const ticketCategories = [
  ["INVERTER", "Inverter problem"],
  ["BATTERY", "Battery problem"],
  ["SOLAR_PANEL", "Solar panel problem"],
  ["INSTALLATION", "Installation issue"],
  ["PERFORMANCE", "System performance"],
  ["MAINTENANCE", "General maintenance"],
  ["OTHER", "Other"],
];

export function PortalSupportPage() {
  const queryClient = useQueryClient();
  const [newOpen, setNewOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["portal-tickets"], queryFn: () => apiGet<Ticket[]>("/customer/tickets") });
  const projects = useQuery({ queryKey: ["portal-projects"], queryFn: () => apiGet<ProjectOption[]>("/customer/projects") });
  const [mode, setMode] = useViewMode("portal-tickets", "list");
  const pager = usePagination(query.data, 6);

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Aftercare"
        title="Support tickets"
        description="Report a fault, ask a question or follow an issue through to resolution."
        actions={<><ViewToggle mode={mode} onChange={setMode} /><Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-3.5 w-3.5" /> New ticket</Button></>}
      />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No support tickets" description="If your inverter shows a warning, the battery runs out too fast or the system is not working well, open a ticket. Give us as much detail as you can." actionLabel="Open a ticket" onAction={() => setNewOpen(true)} icon={LifeBuoy} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "space-y-3"}>
          {pager.pageItems.map((ticket) => (
            <button key={ticket.id} type="button" onClick={() => setSelected(ticket.id)} className="w-full rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand-900/25">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{ticket.reference} · {ticket.category.replaceAll("_", " ")}</p><h2 className="mt-1.5 font-display text-base font-semibold tracking-tight">{ticket.subject}</h2></div>
                <StatusBadge status={ticket.status} />
              </div>
              <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-muted">{ticket.description}</p>
              <div className="mt-3 flex items-center justify-between text-[9px] text-muted"><span>{formatDate(ticket.createdAt)}{ticket.project ? ` · ${ticket.project.title}` : ""}</span><span className="flex items-center gap-1 font-bold text-brand-700">Open conversation <ArrowRight className="h-3 w-3" /></span></div>
            </button>
          ))}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
      <NewTicketModal open={newOpen} onOpenChange={setNewOpen} projects={projects.data ?? []} onCreated={() => { queryClient.invalidateQueries({ queryKey: ["portal-tickets"] }); }} />
      <TicketDetailModal ticketId={selected} onClose={() => setSelected(null)} onChanged={() => queryClient.invalidateQueries({ queryKey: ["portal-tickets"] })} />
      <a href={whatsappLink()} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[11px] font-bold text-brand-800"><MessageCircle className="h-3.5 w-3.5" /> Need urgent help? WhatsApp us</a>
    </div>
  );
}

function NewTicketModal({ open, onOpenChange, projects, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; projects: ProjectOption[]; onCreated: () => void }) {
  const [form, setForm] = useState({ category: "INVERTER", subject: "", description: "", projectId: "" });
  const [attachments, setAttachments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiPost("/customer/tickets", { ...form, projectId: form.projectId || null, attachments });
      toast.success("Your support ticket is open. We will reply soon.");
      setForm({ category: "INVERTER", subject: "", description: "", projectId: "" });
      setAttachments([]);
      onCreated();
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Open a support ticket" description="Tell us what changed, when it started and any fault code you can see. Photos help." size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="ticket-category">
            <Select id="ticket-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {ticketCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </Field>
          <Field label="Related installation (optional)" htmlFor="ticket-project">
            <Select id="ticket-project" value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
              <option value="">Not linked</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.reference} · {project.title}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Subject" htmlFor="ticket-subject">
          <Input id="ticket-subject" required minLength={4} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Short summary of the issue" />
        </Field>
        <Field label="What is happening?" htmlFor="ticket-description" hint="Include the time it started, what you expected and any error code.">
          <Textarea id="ticket-description" required minLength={10} rows={5} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the fault or question…" />
        </Field>
        <CloudinaryUpload onUploaded={setAttachments} maxFiles={4} />
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" loading={loading}>Submit ticket</Button>
        </div>
      </form>
    </Modal>
  );
}

function TicketDetailModal({ ticketId, onClose, onChanged }: { ticketId: string | null; onClose: () => void; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const query = useQuery({
    queryKey: ["portal-ticket", ticketId],
    queryFn: () => apiGet<TicketDetail>(`/customer/tickets/${ticketId}`),
    enabled: Boolean(ticketId),
  });

  const send = async () => {
    if (!ticketId || !reply.trim()) return;
    setSending(true);
    try {
      await apiPost(`/customer/tickets/${ticketId}/messages`, { body: reply, attachments: [] });
      setReply("");
      await query.refetch();
      queryClient.invalidateQueries({ queryKey: ["portal-tickets"] });
      onChanged();
      toast.success("Your reply was sent.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={Boolean(ticketId)} onOpenChange={(value) => { if (!value) onClose(); }} title={query.data?.subject ?? "Support ticket"} description={query.data ? `${query.data.reference} · ${query.data.category.replaceAll("_", " ").toLowerCase()}` : "Loading conversation…"} size="lg">
      {query.isLoading ? <Skeleton className="h-48" /> : query.isError || !query.data ? <ErrorState onRetry={() => query.refetch()} /> : (
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={query.data.status} />
            <span className="text-[10px] text-muted">Opened {formatDateTime(query.data.createdAt)}</span>
          </div>
          <div className="space-y-3">
            {query.data.messages.map((message) => (
              <div key={message.id} className="rounded-xl border border-line bg-canvas p-4">
                <div className="flex items-center justify-between gap-3"><p className="text-[10px] font-bold">{message.authorId === query.data.customerId ? "You" : "Support team"}</p><span className="text-[9px] text-muted">{formatDateTime(message.createdAt)}</span></div>
                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-ink/75">{message.body}</p>
                {message.attachments?.length ? <div className="mt-2 flex flex-wrap gap-2">{message.attachments.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[9px] font-semibold text-brand-700"><ExternalLink className="h-3 w-3" /> Attachment</a>)}</div> : null}
              </div>
            ))}
          </div>
          {query.data.status !== "CLOSED" ? (
            <div className="mt-5 border-t border-line pt-4">
              <Textarea rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Add more detail or reply to the team…" />
              <div className="mt-2 flex justify-end"><Button size="sm" loading={sending} onClick={() => void send()} disabled={!reply.trim()}><Send className="h-3.5 w-3.5" /> Send reply</Button></div>
            </div>
          ) : <p className="mt-4 rounded-lg bg-canvas p-3 text-[10px] text-muted">This ticket is closed. Open a new ticket if you need more help.</p>}
        </div>
      )}
    </Modal>
  );
}

export function PortalMaintenancePage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ type: "Routine inspection", description: "", preferredDate: "", projectId: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const requests = useQuery({ queryKey: ["portal-maintenance"], queryFn: () => apiGet<Array<{ id: string; reference: string; type: string; description: string; status: string; preferredDate: string | null; createdAt: string; project: { title: string } | null }>>("/customer/maintenance") });
  const projects = useQuery({ queryKey: ["portal-projects"], queryFn: () => apiGet<ProjectOption[]>("/customer/projects") });
  const pager = usePagination(requests.data, 5);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await apiPost("/customer/maintenance", {
        ...form,
        projectId: form.projectId || null,
        preferredDate: form.preferredDate ? new Date(`${form.preferredDate}T09:00:00`).toISOString() : null,
      });
      toast.success("Maintenance request sent.");
      setForm({ type: "Routine inspection", description: "", preferredDate: "", projectId: "" });
      queryClient.invalidateQueries({ queryKey: ["portal-maintenance"] });
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <DashboardPageHeader eyebrow="Aftercare" title="Maintenance" description="Request a service visit or routine inspection. The team will confirm a date with you." />
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionCard title="Request maintenance" description="Describe the system and what you need.">
          <form onSubmit={submit} className="space-y-3">
            <Field label="Service type" htmlFor="maintenance-type">
              <Select id="maintenance-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                {["Routine inspection", "Battery performance check", "Inverter service", "Panel cleaning", "System fault follow-up", "Other"].map((type) => <option key={type}>{type}</option>)}
              </Select>
            </Field>
            <Field label="Related installation (optional)" htmlFor="maintenance-project">
              <Select id="maintenance-project" value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
                <option value="">Not linked</option>
                {projects.data?.map((project) => <option key={project.id} value={project.id}>{project.reference} · {project.title}</option>)}
              </Select>
            </Field>
            <Field label="Preferred date (optional)" htmlFor="maintenance-date">
              <Input id="maintenance-date" type="date" min={new Date(Date.now() + 86400000).toISOString().split("T")[0]} value={form.preferredDate} onChange={(event) => setForm({ ...form, preferredDate: event.target.value })} />
            </Field>
            <Field label="What needs attention?" htmlFor="maintenance-description">
              <Textarea id="maintenance-description" rows={4} required minLength={10} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the issue or the service you want…" />
            </Field>
            {formError ? <p className="text-[10px] text-red-600">{formError}</p> : null}
            <Button type="submit" loading={submitting} className="w-full" size="sm"><Wrench className="h-3.5 w-3.5" /> Send request</Button>
          </form>
        </SectionCard>
        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Your requests</h2>
          {requests.isLoading ? <Skeleton className="h-48" /> : requests.isError ? <ErrorState onRetry={() => requests.refetch()} /> : !requests.data?.length ? (
            <EmptyState title="No maintenance requests" description="Your service requests and their status will appear here." icon={CalendarDays} />
          ) : (
            <>
            <div className="space-y-3">
              {pager.pageItems.map((request) => (
                <div key={request.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{request.reference}</p><p className="mt-1 text-xs font-semibold">{request.type}</p></div><StatusBadge status={request.status} /></div>
                  <p className="mt-2 text-[10px] leading-5 text-muted">{request.description}</p>
                  <p className="mt-2 text-[9px] text-muted">Requested {formatDate(request.createdAt)}{request.preferredDate ? ` · Preferred ${formatDate(request.preferredDate)}` : ""}</p>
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

export function PortalWarrantiesPage() {
  const query = useQuery({ queryKey: ["portal-warranties"], queryFn: () => apiGet<Array<{ id: string; equipmentName: string; manufacturer: string; model: string | null; serialNumber: string | null; installedAt: string; expiresAt: string; warrantyMonths: number; terms: string; documentUrl: string | null; project: { title: string; reference: string } | null }>>("/customer/warranties") });
  const [mode, setMode] = useViewMode("portal-warranties", "grid");
  const pager = usePagination(query.data, 6);
  return (
    <div>
      <DashboardPageHeader eyebrow="Aftercare" title="Warranties" description="Warranty cover is saved with the real maker terms, model and serial number." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No warranty records yet" description="When equipment is installed and we record the serial numbers, the warranty details appear here." icon={ShieldCheck} />
      ) : (
        <>
        <div className={mode === "grid" ? "grid gap-3 md:grid-cols-2" : "space-y-3"}>
          {pager.pageItems.map((warranty) => {
            const expired = new Date(warranty.expiresAt) < new Date();
            return (
              <div key={warranty.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{warranty.manufacturer}</p><h2 className="mt-1.5 font-display text-base font-semibold tracking-tight">{warranty.equipmentName}</h2></div>
                  <span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${expired ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{expired ? "Expired" : "Active"}</span>
                </div>
                <div className="mt-4"><DataRow label="Model" value={warranty.model ?? "On file"} /><DataRow label="Serial number" value={warranty.serialNumber ?? "On file"} /><DataRow label="Installed" value={formatDate(warranty.installedAt)} /><DataRow label="Expires" value={formatDate(warranty.expiresAt)} /><DataRow label="Cover period" value={`${warranty.warrantyMonths} months`} /></div>
                <p className="mt-3 line-clamp-3 text-[10px] leading-5 text-muted">{warranty.terms}</p>
                {warranty.documentUrl ? <a href={warranty.documentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-brand-700"><ExternalLink className="h-3 w-3" /> Warranty document</a> : null}
              </div>
            );
          })}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-white p-4 text-[10px] leading-5 text-muted">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        Warranty cover follows the maker's terms. We check physical damage, water damage, repairs not approved by us and normal wear separately.
      </div>
    </div>
  );
}
