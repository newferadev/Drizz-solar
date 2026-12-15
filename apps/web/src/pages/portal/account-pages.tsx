import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, CheckCheck, MailCheck, ShieldCheck, UserRound } from "lucide-react";
import { formatDateTime } from "@solar/shared";
import { DashboardPageHeader, SectionCard } from "@/components/dashboard/page-header";
import { PushToggle } from "@/components/notifications/push-toggle";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, usePagination } from "@/components/ui/list-controls";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { useAuthStore, type SessionUser } from "@/stores/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export function PortalNotificationsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["portal-notifications"], queryFn: () => apiGet<Notification[]>("/notifications") });
  const pager = usePagination(query.data, 10);

  const markRead = async (id: string) => {
    try {
      await apiPatch(`/notifications/${id}/read`);
      queryClient.invalidateQueries({ queryKey: ["portal-notifications"] });
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };
  const readAll = async () => {
    try {
      await apiPost("/notifications/read-all");
      queryClient.invalidateQueries({ queryKey: ["portal-notifications"] });
      toast.success("All messages are marked as read.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Account"
        title="Notifications"
        description="Quotation, payment, project and support updates."
        actions={query.data?.some((item) => !item.readAt) ? <Button variant="secondary" size="sm" onClick={() => void readAll()}><CheckCheck className="h-3.5 w-3.5" /> Mark all read</Button> : undefined}
      />
      <div className="mb-4"><PushToggle /></div>
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="Nothing new" description="Project updates, payments and support replies will appear here." icon={Bell} />
      ) : (
        <SectionCard noPadding>
          {pager.pageItems.map((notification) => (
            <div key={notification.id} className={cn("flex gap-3 border-b border-line px-5 py-4 last:border-0", !notification.readAt && "bg-sun-500/[0.06]")}>
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", notification.readAt ? "bg-line" : "bg-sun-500")} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{notification.title}</p>
                  <span className="text-[9px] text-muted">{formatDateTime(notification.createdAt)}</span>
                </div>
                <p className="mt-1 text-[11px] leading-5 text-muted">{notification.message}</p>
                {notification.link ? <a href={notification.link} className="mt-1.5 inline-block text-[10px] font-bold text-brand-700">Open record →</a> : null}
              </div>
              {!notification.readAt ? <button type="button" onClick={() => void markRead(notification.id)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-brand-900" aria-label="Mark as read"><Check className="h-3.5 w-3.5" /></button> : null}
            </div>
          ))}
        </SectionCard>
      )}
      <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
    </div>
  );
}

export function PortalProfilePage() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [form, setForm] = useState({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phone: user?.phone ?? "",
    companyName: user?.profile?.companyName ?? "",
    address: user?.profile?.address ?? "",
    city: user?.profile?.city ?? "",
    state: user?.profile?.state ?? "Lagos",
  });
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const data = await apiPatch<{ user: SessionUser }>("/auth/profile", {
        ...form,
        companyName: form.companyName || null,
        address: form.address || null,
        city: form.city || null,
        state: form.state || null,
      });
      setUser(data.user);
      toast.success("Profile updated.");
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await apiPost("/auth/resend-verification");
      toast.success("We sent a new verification email. Please check your inbox.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <DashboardPageHeader eyebrow="Account" title="Profile" description="Keep your contact and property details current so we can reach you and prepare accurate documents." />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Your details">
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" htmlFor="profile-first"><Input id="profile-first" value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></Field>
              <Field label="Last name" htmlFor="profile-last"><Input id="profile-last" value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></Field>
              <Field label="Phone number" htmlFor="profile-phone"><Input id="profile-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
              <Field label="Company (optional)" htmlFor="profile-company"><Input id="profile-company" value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></Field>
            </div>
            <Field label="Property address" htmlFor="profile-address"><Input id="profile-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Street, building or estate" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="City / area" htmlFor="profile-city"><Input id="profile-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></Field>
              <Field label="State" htmlFor="profile-state">
                <Select id="profile-state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>
                  {["Lagos", "Ogun", "Oyo", "Osun", "Ondo", "Ekiti", "FCT — Abuja", "Rivers", "Enugu", "Anambra", "Delta", "Edo", "Other"].map((state) => <option key={state}>{state}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Email address" htmlFor="profile-email" hint="Contact support if you need to change your sign-in email."><Input id="profile-email" value={user?.email ?? ""} disabled /></Field>
            {error ? <p className="text-xs text-red-600">{error}</p> : null}
            <Button type="submit" loading={saving}>Save changes</Button>
          </form>
        </SectionCard>
        <div className="space-y-4">
          <PushToggle />
          <SectionCard title="Account security">
            <div className="flex items-start gap-3">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", user?.emailVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
                {user?.emailVerified ? <MailCheck className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-xs font-semibold">{user?.emailVerified ? "Email verified" : "Email not verified"}</p>
                <p className="mt-1 text-[10px] leading-5 text-muted">{user?.emailVerified ? "Your email address is confirmed." : "Confirm your email to keep your account safe and get important updates."}</p>
                {!user?.emailVerified ? <Button size="sm" variant="secondary" className="mt-3" loading={resending} onClick={() => void resend()}>Resend verification</Button> : null}
              </div>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-[10px] leading-5 text-muted">You can reset your password from the sign-in page. For your safety, we sign you out after a long time away.</p>
            </div>
          </SectionCard>
          <SectionCard title="Need a change we do not support here?">
            <p className="text-[10px] leading-5 text-muted">Contact us to change your sign-in email, close your account or fix a payment record. We must keep some records for warranty and accounting.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => window.location.assign("/contact")}>Contact support</Button>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
