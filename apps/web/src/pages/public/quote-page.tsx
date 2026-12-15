import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Download, LockKeyhole, MessageCircle, XCircle } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/badge";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Logo } from "@/components/brand/logo";
import { apiGet, apiPost, apiErrorMessage } from "@/lib/api";
import { BUSINESS, whatsappLink } from "@/lib/content";

interface QuoteItem {
  id: string;
  description: string;
  category: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface PublicQuote {
  reference: string;
  title: string;
  status: string;
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentTerms: string;
  notes: string | null;
  validUntil: string;
  sentAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  items: QuoteItem[];
  customerName: string | null;
}

const API_BASE = import.meta.env.VITE_API_URL || "/api";

export function QuotePage() {
  const { token } = useParams();
  const [confirm, setConfirm] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["public-quotation", token],
    queryFn: () => apiGet<PublicQuote>(`/public/quotations/${token}`),
    enabled: Boolean(token),
  });

  const respond = useMutation({
    mutationFn: (action: "accept" | "reject") => apiPost(`/public/quotations/${token}/respond`, { action }),
    onSuccess: () => {
      setConfirm(null);
      query.refetch();
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  if (query.isLoading) {
    return <div className="mx-auto max-w-4xl px-5 py-16"><Skeleton className="h-96" /></div>;
  }
  if (query.isError || !query.data) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="display-md">Quotation not found.</h1>
        <p className="mt-3 text-sm text-muted">This link may have been replaced or removed. Contact us if you need an updated proposal.</p>
        <Link to="/contact" className="mt-6 inline-block"><Button>Contact us</Button></Link>
      </div>
    );
  }

  const quote = query.data;
  const open = quote.status === "SENT";
  const accepted = quote.status === "ACCEPTED";
  const pdfUrl = `${API_BASE}/documents/quotations/${token}.pdf`;

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Logo />
          <span className="flex items-center gap-1.5 text-[10px] font-semibold text-muted"><LockKeyhole className="h-3 w-3" /> Secure proposal</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Quotation {quote.reference}</p>
            <h1 className="display-md mt-3 max-w-2xl">{quote.title}</h1>
            <p className="mt-3 text-sm text-muted">
              {quote.customerName ? `Prepared for ${quote.customerName}` : "Prepared for you"} · Valid until {formatDate(quote.validUntil)}
            </p>
          </div>
          <StatusBadge status={quote.status} />
        </div>

        {accepted ? (
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-sm font-bold text-emerald-900">Quotation accepted</p>
              <p className="mt-1 text-xs leading-6 text-emerald-800">Thank you. We will contact you about the deposit and scheduling. If you have an account, the next steps appear in your portal.</p>
              <Link to="/login" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">Open customer portal <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </div>
        ) : null}
        {quote.status === "REJECTED" ? (
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-bold text-red-900">Quotation declined</p>
              <p className="mt-1 text-xs leading-6 text-red-700">This proposal has been marked as rejected. Contact us if you would like an updated option.</p>
            </div>
          </div>
        ) : null}
        {quote.status === "EXPIRED" ? (
          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">This quotation has expired. Please ask for an updated proposal before you decide.</div>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_0.8fr]">
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="hidden grid-cols-[1fr_60px_100px_100px] gap-3 border-b border-line bg-canvas px-5 py-3 text-[9px] font-bold uppercase tracking-[0.14em] text-muted sm:grid">
              <span>Description</span><span className="text-right">Qty</span><span className="text-right">Unit</span><span className="text-right">Total</span>
            </div>
            {quote.items.map((item) => (
              <div key={item.id} className="grid gap-2 border-b border-line px-5 py-4 last:border-0 sm:grid-cols-[1fr_60px_100px_100px] sm:items-center sm:gap-3">
                <div>
                  <p className="text-xs font-bold text-ink">{item.description}</p>
                  <p className="mt-1 text-[10px] text-muted">{item.category}</p>
                  <p className="mt-1 text-[10px] font-semibold text-ink sm:hidden">{formatNaira(item.total)}</p>
                </div>
                <span className="hidden text-right text-xs tabular text-muted sm:block">{item.quantity}</span>
                <span className="hidden text-right text-xs tabular text-muted sm:block">{formatNaira(item.unitPrice)}</span>
                <span className="hidden text-right text-xs font-semibold tabular sm:block">{formatNaira(item.total)}</span>
              </div>
            ))}
            <div className="bg-canvas px-5 py-4">
              <div className="ml-auto max-w-xs space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="font-semibold tabular">{formatNaira(quote.subtotal)}</span></div>
                {quote.discount ? <div className="flex justify-between"><span className="text-muted">Discount</span><span className="font-semibold tabular">−{formatNaira(quote.discount)}</span></div> : null}
                {quote.taxAmount ? <div className="flex justify-between"><span className="text-muted">Tax</span><span className="font-semibold tabular">{formatNaira(quote.taxAmount)}</span></div> : null}
                <div className="flex justify-between border-t border-line pt-2 text-sm"><span className="font-bold">Total</span><span className="font-bold tabular">{formatNaira(quote.total)}</span></div>
                <p className="text-[9px] leading-4 text-muted">We confirm the final design and price after we check your site.</p>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-canvas p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">Payment terms</p>
              <p className="mt-2 text-xs leading-6 text-muted">{quote.paymentTerms}</p>
              {quote.notes ? <><p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">Notes</p><p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted">{quote.notes}</p></> : null}
              <a href={pdfUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-brand-800 link-underline">
                <Download className="h-3.5 w-3.5" /> Download PDF
              </a>
            </div>
            {open ? (
              <div className="rounded-2xl border border-brand-900/15 bg-brand-900 p-5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sun-500">Your decision</p>
                <p className="mt-2 text-xs leading-6 text-white/55">Accepting confirms the work and payment terms. We confirm the final equipment after we check your site.</p>
                <div className="mt-4 space-y-2">
                  <Button variant="sun" className="w-full" onClick={() => { setError(null); setConfirm("accept"); }}>Accept quotation</Button>
                  <Button variant="outlineLight" className="w-full" onClick={() => { setError(null); setConfirm("reject"); }}>Decline</Button>
                </div>
              </div>
            ) : null}
            <a href={whatsappLink(`Hello Drizz Solar, I have a question about quotation ${quote.reference}.`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-3 text-xs font-bold text-brand-800">
              <MessageCircle className="h-4 w-4" /> Ask a question
            </a>
          </aside>
        </div>
      </main>
      <footer className="border-t border-line py-8 text-center text-[10px] text-muted">
        {BUSINESS.name} · {BUSINESS.phone} · {BUSINESS.email}
      </footer>

      <Modal
        open={Boolean(confirm)}
        onOpenChange={(value) => { if (!value) setConfirm(null); }}
        title={confirm === "accept" ? "Accept this quotation?" : "Decline this quotation?"}
        description={confirm === "accept" ? "This records your approval of the scope and payment terms. We will contact you about the deposit." : "We will record your decision. You can still speak with us about changes."}
        size="sm"
      >
        {error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p> : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant={confirm === "accept" ? "primary" : "danger"}
            className="flex-1"
            loading={respond.isPending}
            onClick={() => confirm && respond.mutate(confirm)}
          >
            {confirm === "accept" ? "Yes, accept" : "Yes, decline"}
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => setConfirm(null)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}
