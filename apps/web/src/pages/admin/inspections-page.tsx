import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Check, Clock3, MapPin, Phone, X } from "lucide-react";
import { formatDate } from "@solar/shared";
import { DashboardPageHeader, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { apiGet, apiPatch, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Inspection {
  id: string; reference: string; scheduledDate: string | null; timeSlot: string; address: string; city: string; state: string; propertyType: string; notes: string | null; adminNotes: string | null; status: string;
  customer: { id: string; firstName: string; lastName: string; phone: string; email: string } | null;
  assignedTo: { id: string; firstName: string; lastName: string } | null;
}

const statuses = ["PENDING", "APPROVED", "RESCHEDULED", "COMPLETED", "CANCELLED"];

export function AdminInspectionsPage() {
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState<Inspection | null>(null);
  const [mode, setMode] = useViewMode("admin-inspections", "grid");
  const query = useQuery({
    queryKey: ["admin-inspections", status],
    queryFn: () => apiGet<Inspection[]>(`/admin/inspections${status !== "ALL" ? `?status=${status}` : ""}`),
  });
  const pager = usePagination(query.data, 8);

  const grouped = pager.pageItems.reduce<Record<string, Inspection[]>>((groups, inspection) => {
    const key = inspection.scheduledDate ? new Date(inspection.scheduledDate).toISOString().split("T")[0]! : "Unscheduled";
    (groups[key] ??= []).push(inspection);
    return groups;
  }, {});
  const orderedKeys = Object.keys(grouped).sort((a, b) => a === "Unscheduled" ? 1 : b === "Unscheduled" ? -1 : a.localeCompare(b));

  return (
    <div>
      <DashboardPageHeader eyebrow="Sales" title="Inspections" description="Review visit requests, confirm times and record what you find on site. Two visits cannot share the same time." actions={<><ViewToggle mode={mode} onChange={setMode} /><Select value={status} onChange={(event) => setStatus(event.target.value)} className="h-9 text-xs">{["ALL", ...statuses].map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item.replaceAll("_", " ")}</option>)}</Select></>} />
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No inspections" description="Requests from the contact page and admin scheduling appear here." icon={CalendarCheck} />
      ) : (
        <div className="space-y-5">
          {orderedKeys.map((key) => (
            <section key={key}>
              <div className="mb-2 flex items-center gap-2"><CalendarCheck className="h-3.5 w-3.5 text-brand-700" /><h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{key === "Unscheduled" ? "Awaiting date" : formatDate(key)}</h2><span className="rounded-full bg-brand-900/5 px-2 py-0.5 text-[8px] font-bold text-muted">{grouped[key]?.length}</span></div>
              <div className={mode === "grid" ? "grid gap-2 md:grid-cols-2" : "space-y-2"}>
                {grouped[key]?.map((inspection) => (
                  <button key={inspection.id} type="button" onClick={() => setSelected(inspection)} className="rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand-900/25">
                    <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{inspection.reference}</p><p className="mt-1 text-xs font-semibold">{inspection.customer ? `${inspection.customer.firstName} ${inspection.customer.lastName}` : "Website customer"}</p></div><StatusBadge status={inspection.status} /></div>
                    <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted"><Clock3 className="h-3 w-3" /> {inspection.timeSlot} · {inspection.propertyType.toLowerCase()}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted"><MapPin className="h-3 w-3" /> {inspection.address}, {inspection.city}</p>
                    {inspection.customer ? <p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted"><Phone className="h-3 w-3" /> {inspection.customer.phone}</p> : null}
                  </button>
                ))}
              </div>
            </section>
          ))}
          <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </div>
      )}
      <InspectionModal inspection={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function InspectionModal({ inspection, onClose }: { inspection: Inspection | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [readyId, setReadyId] = useState<string | null>(null);

  if (inspection && readyId !== inspection.id) {
    setReadyId(inspection.id);
    setStatus(inspection.status);
    setDate(inspection.scheduledDate?.split("T")[0] ?? "");
    setTime(inspection.timeSlot);
    setNotes(inspection.adminNotes ?? "");
  }

  const update = useMutation({
    mutationFn: () => apiPatch(`/admin/inspections/${inspection?.id}`, {
      status,
      ...(date ? { scheduledDate: new Date(`${date}T${time.split(":")[0]?.padStart(2, "0") ?? "09"}:00:00`).toISOString() } : {}),
      timeSlot: time,
      adminNotes: notes,
    }),
    onSuccess: () => { toast.success("Inspection updated."); queryClient.invalidateQueries({ queryKey: ["admin-inspections"] }); onClose(); },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  return (
    <Modal open={Boolean(inspection)} onOpenChange={(value) => { if (!value) onClose(); }} title={inspection ? `Inspection ${inspection.reference}` : "Inspection"} description={inspection?.customer ? `${inspection.customer.firstName} ${inspection.customer.lastName} · ${inspection.customer.phone}` : inspection?.address} size="md">
      {inspection ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-canvas p-3 text-[11px] leading-5 text-muted">{inspection.address}, {inspection.city}, {inspection.state}{inspection.notes ? <><br /><strong className="text-ink">Customer note:</strong> {inspection.notes}</> : null}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status" htmlFor="inspection-status"><Select id="inspection-status" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select></Field>
            <Field label="Date" htmlFor="inspection-date"><Input id="inspection-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
            <Field label="Time slot" htmlFor="inspection-time"><Select id="inspection-time" value={time} onChange={(event) => setTime(event.target.value)}>{["09:00 - 11:00", "12:00 - 14:00", "15:00 - 17:00"].map((slot) => <option key={slot}>{slot}</option>)}</Select></Field>
          </div>
          <Field label="Site findings / admin notes" htmlFor="inspection-notes"><Textarea id="inspection-notes" rows={5} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Roof condition, supply, earthing, equipment location, next step…" /></Field>
          {error ? <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[10px] text-red-700">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" size="sm" onClick={() => { setStatus("CANCELLED"); }}><X className="h-3.5 w-3.5" /> Mark cancelled</Button>
            <Button type="button" size="sm" loading={update.isPending} onClick={() => update.mutate()}><Check className="h-3.5 w-3.5" /> Save update</Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
