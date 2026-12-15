import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CheckCircle2, CreditCard, Download, Loader2, ReceiptText, ShieldCheck } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, usePagination } from "@/components/ui/list-controls";
import { apiGet, apiPost, apiErrorMessage, openProtectedPdf } from "@/lib/api";
import { toast } from "sonner";

interface Payment {
  id: string;
  reference: string;
  amount: number;
  status: string;
  purpose: string;
  channel: string | null;
  paidAt: string | null;
  createdAt: string;
  invoice: { number: string } | null;
  project: { reference: string; title: string } | null;
  quotation: { reference: string } | null;
}

interface Invoice {
  id: string;
  number: string;
  status: string;
  total: number;
  amountPaid: number;
  dueDate: string;
  issuedAt: string;
  notes: string | null;
  project: { reference: string; title: string } | null;
  items: Array<{ id: string; description: string; quantity: number; unitPrice: number; total: number }>;
}

export function PortalPaymentsPage() {
  const [params, setParams] = useSearchParams();
  const reference = params.get("reference");
  const queryClient = useQueryClient();
  const verifiedOnce = useRef(false);
  const [verifyState, setVerifyState] = useState<"idle" | "checking" | "success" | "failed">("idle");

  const query = useQuery({ queryKey: ["portal-payments"], queryFn: () => apiGet<Payment[]>("/customer/payments") });
  const pager = usePagination(query.data, 10);

  useEffect(() => {
    if (!reference || verifiedOnce.current) return;
    verifiedOnce.current = true;
    setVerifyState("checking");
    apiPost<{ status: string }>("/payments/verify", { reference })
      .then(() => {
        setVerifyState("success");
        toast.success("Payment confirmed. Thank you.");
        queryClient.invalidateQueries({ queryKey: ["portal-payments"] });
        queryClient.invalidateQueries({ queryKey: ["portal-invoices"] });
        queryClient.invalidateQueries({ queryKey: ["portal-summary"] });
        params.delete("reference");
        setParams(params, { replace: true });
      })
      .catch((error) => {
        setVerifyState("failed");
        toast.error(apiErrorMessage(error));
      });
  }, [reference, queryClient, params, setParams]);

  return (
    <div>
      <DashboardPageHeader eyebrow="Money" title="Payments" description="We check every payment ourselves before we update your account. Returning to this page alone does not count as payment." />
      {verifyState !== "idle" ? (
        <div className={`mb-4 flex items-start gap-3 rounded-2xl border p-4 ${verifyState === "success" ? "border-emerald-200 bg-emerald-50" : verifyState === "failed" ? "border-red-200 bg-red-50" : "border-line bg-white"}`}>
          {verifyState === "checking" ? <Loader2 className="h-5 w-5 animate-spin text-brand-700" /> : verifyState === "success" ? <CheckCircle2 className="h-5 w-5 text-emerald-700" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
          <div><p className="text-xs font-bold">{verifyState === "checking" ? "Verifying your payment" : verifyState === "success" ? "Payment confirmed" : "We could not confirm this payment yet"}</p><p className="mt-1 text-[10px] leading-5 text-muted">{verifyState === "checking" ? "We are checking your payment with Paystack now." : verifyState === "success" ? "Your invoice and receipt have been updated." : "If you were debited, contact us with the payment reference. We will check it manually."}</p></div>
        </div>
      ) : null}
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No payments yet" description="Online payments and payments recorded by our team will appear here. Each payment has a receipt you can download." actionLabel="View invoices" actionTo="/portal/invoices" icon={CreditCard} />
      ) : (
        <SectionCard noPadding>
          <div className="hidden grid-cols-[1.3fr_1fr_0.7fr_0.8fr] gap-4 border-b border-line bg-canvas px-5 py-3 text-[9px] font-bold uppercase tracking-[0.12em] text-muted sm:grid">
            <span>Reference</span><span>Purpose</span><span>Date</span><span className="text-right">Amount</span>
          </div>
          {pager.pageItems.map((payment) => (
            <div key={payment.id} className="grid gap-3 border-b border-line px-5 py-4 last:border-0 sm:grid-cols-[1.3fr_1fr_0.7fr_0.8fr] sm:items-center">
              <div>
                <p className="text-[11px] font-semibold">{payment.reference}</p>
                <p className="mt-0.5 text-[9px] text-muted">{payment.invoice?.number ?? payment.project?.reference ?? payment.quotation?.reference ?? "Account payment"}</p>
              </div>
              <div className="flex items-center gap-2"><StatusBadge status={payment.status} /><span className="text-[10px] text-muted">{payment.purpose.replaceAll("_", " ")}</span></div>
              <p className="text-[10px] text-muted">{formatDate(payment.paidAt ?? payment.createdAt)}</p>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <p className="text-xs font-bold tabular">{formatNaira(payment.amount)}</p>
                {payment.status === "SUCCESS" ? (
                  <button type="button" onClick={() => void openProtectedPdf(`/documents/payments/${payment.id}/receipt.pdf`).catch((error) => toast.error(apiErrorMessage(error)))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:text-brand-900" aria-label="Download receipt">
                    <Download className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </SectionCard>
      )}
      <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-white p-4 text-[10px] leading-5 text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        Paystack handles your payment. We do not keep your card number or security code (CVV) on this site.
      </div>
    </div>
  );
}

export function PortalInvoicesPage() {
  const query = useQuery({ queryKey: ["portal-invoices"], queryFn: () => apiGet<Invoice[]>("/customer/invoices") });
  const [paying, setPaying] = useState<string | null>(null);
  const pager = usePagination(query.data, 5);

  const payInvoice = async (invoice: Invoice) => {
    setPaying(invoice.id);
    try {
      const data = await apiPost<{ authorizationUrl: string }>("/payments/initialize", {
        purpose: "FINAL",
        invoiceId: invoice.id,
      });
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      toast.error(apiErrorMessage(error));
      setPaying(null);
    }
  };

  return (
    <div>
      <DashboardPageHeader eyebrow="Money" title="Invoices" description="Download a PDF, check what has been paid and settle a balance securely through Paystack." />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? (
        <EmptyState title="No invoices yet" description="Invoices appear after an accepted quotation or a project milestone. You can pay the balance from this page." actionLabel="View quotations" actionTo="/portal/quotations" icon={ReceiptText} />
      ) : (
        <>
        <div className="space-y-3">
          {pager.pageItems.map((invoice) => {
            const balance = invoice.total - invoice.amountPaid;
            return (
              <div key={invoice.id} className="rounded-2xl border border-line bg-white">
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><p className="font-display text-base font-semibold tracking-tight">{invoice.number}</p><StatusBadge status={invoice.status} /></div>
                    <p className="mt-1.5 text-[10px] text-muted">{invoice.project?.title ?? "Account invoice"} · Issued {formatDate(invoice.issuedAt)} · Due {formatDate(invoice.dueDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] text-muted">Balance</p>
                    <p className="font-display text-xl font-semibold tabular">{formatNaira(balance)}</p>
                    <p className="text-[9px] text-muted">of {formatNaira(invoice.total)}</p>
                  </div>
                </div>
                <div className="border-t border-line px-5 py-3">
                  {invoice.items.map((item) => <div key={item.id} className="flex justify-between py-1.5 text-[10px]"><span className="text-muted">{item.description}</span><span className="font-semibold tabular">{formatNaira(item.total)}</span></div>)}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas px-5 py-3">
                  <button type="button" onClick={() => void openProtectedPdf(`/documents/invoices/${invoice.id}.pdf`).catch((error) => toast.error(apiErrorMessage(error)))} className="inline-flex items-center gap-1.5 text-[10px] font-bold text-brand-800">
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </button>
                  {balance > 0 ? (
                    <Button size="sm" loading={paying === invoice.id} onClick={() => void payInvoice(invoice)}>
                      Pay {formatNaira(balance)} <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : <span className="text-[10px] font-bold text-emerald-700">Settled</span>}
                </div>
              </div>
            );
          })}
        </div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}
