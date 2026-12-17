import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Lock,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  User,
} from "lucide-react";
import { formatNaira } from "@solar/shared";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { productLabel, type MarketProduct } from "@/components/marketplace/product-card";
import { apiErrorMessage, apiGet, apiPost } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { useMarketplaceCart } from "@/stores/marketplace-cart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATES = ["Lagos", "Ogun", "Oyo", "Osun", "Ondo", "Ekiti", "FCT — Abuja", "Rivers", "Enugu", "Anambra", "Delta", "Edo", "Other"];

const STEPS = [
  { label: "Cart", done: true },
  { label: "Delivery", done: false },
  { label: "Payment", done: false },
];

export function PortalMarketplaceCheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const cart = useMarketplaceCart((state) => state.items);
  const cartSetQuantity = useMarketplaceCart((state) => state.setQuantity);
  const clearCart = useMarketplaceCart((state) => state.clear);

  const [form, setForm] = useState({
    customerName: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
    phone: user?.phone ?? "",
    address: user?.profile?.address ?? "",
    city: user?.profile?.city ?? "",
    state: user?.profile?.state ?? "Lagos",
    note: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<{ id: string; message: string } | null>(null);

  const productsQuery = useQuery({
    queryKey: ["portal-marketplace-products"],
    queryFn: () => apiGet<{ items: MarketProduct[]; total: number }>("/customer/marketplace/products?limit=100"),
  });

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([productId, quantity]) => {
          const product = productsQuery.data?.items.find((item) => item.id === productId);
          return product ? { product, quantity } : null;
        })
        .filter((line): line is { product: MarketProduct; quantity: number } => Boolean(line)),
    [cart, productsQuery.data],
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  const update = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const setQuantity = (productId: string, quantity: number, max: number) => cartSetQuantity(productId, quantity, max);

  const submit = useMutation({
    mutationFn: async () => {
      const order = await apiPost<{ id: string }>("/customer/marketplace/orders", {
        ...form,
        items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
      });
      queryClient.invalidateQueries({ queryKey: ["portal-marketplace-orders"] });
      queryClient.invalidateQueries({ queryKey: ["portal-marketplace-products"] });
      try {
        const pay = await apiPost<{ authorizationUrl: string }>(`/customer/marketplace/orders/${order.id}/pay`);
        return { kind: "pay" as const, authorizationUrl: pay.authorizationUrl };
      } catch (payError) {
        return { kind: "saved" as const, orderId: order.id, message: apiErrorMessage(payError) };
      }
    },
    onSuccess: (data) => {
      clearCart();
      if (data.kind === "pay") {
        toast("Opening Paystack. Finish your payment there.");
        window.location.assign(data.authorizationUrl);
        return;
      }
      setSavedOrder({ id: data.orderId, message: data.message });
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  if (productsQuery.isLoading) return <Skeleton className="h-[520px]" />;
  if (productsQuery.isError) {
    return (
      <div>
        <BackLink />
        <ErrorState onRetry={() => productsQuery.refetch()} />
      </div>
    );
  }
  if (!lines.length) {
    return (
      <div>
        <BackLink />
        <EmptyState
          className="mt-5"
          icon={savedOrder ? AlertCircle : ShoppingCart}
          title={savedOrder ? "Order saved. Payment did not start." : "Your cart is empty"}
          description={
            savedOrder
              ? `We saved your order, but Paystack did not open. Go to My orders and tap Pay now to try again. ${savedOrder.message}`
              : "Add a product from the marketplace. Then come back here to check out."
          }
          actionLabel={savedOrder ? "Go to My orders" : "Browse products"}
          actionTo={savedOrder ? undefined : "/portal/marketplace"}
          onAction={savedOrder ? () => navigate(`/portal/marketplace?order=${savedOrder.id}`) : undefined}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <BackLink />

      <section className="relative overflow-hidden rounded-[2rem] border border-brand-900/20 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-lift sm:p-8">
        <span className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-sun-500/25 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.18em] text-sun-300">
              <Lock className="h-3 w-3" /> Secure checkout
            </span>
            <h1 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-4xl">
              Check your order. Then pay with Paystack.
            </h1>
            <p className="mt-3 max-w-xl text-xs leading-6 text-white/65 sm:text-[13px]">
              Tell us where to deliver. Paystack handles your card or transfer on a secure page. We do not keep your card details.
            </p>
          </div>
          <ol className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
            {STEPS.map((step, index) => (
              <li
                key={step.label}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5",
                  step.done
                    ? "border-sun-400/40 bg-sun-500/15 text-sun-200"
                    : index === 1
                      ? "border-white/25 bg-white/10 text-white"
                      : "border-white/10 text-white/45",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold",
                    step.done ? "bg-sun-500 text-brand-950" : index === 1 ? "bg-white text-brand-900" : "bg-white/10",
                  )}
                >
                  {step.done ? <Check className="h-3 w-3" /> : index + 1}
                </span>
                {step.label}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <form
          id="marketplace-checkout-form"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            setSavedOrder(null);
            submit.mutate();
          }}
          className="space-y-5"
        >
          <section className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-[0_20px_60px_-45px_rgba(5,38,34,0.45)]">
            <header className="flex items-start gap-3 border-b border-line bg-gradient-to-r from-brand-50 via-white to-sun-50/60 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-900 text-sun-400 shadow-teal">
                <Truck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight">Delivery details</h2>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">We use these details to send your order and reach you about delivery.</p>
              </div>
            </header>

            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Name of receiver" htmlFor="checkout-name">
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600/70" />
                  <Input
                    id="checkout-name"
                    required
                    autoComplete="name"
                    value={form.customerName}
                    onChange={(event) => update("customerName", event.target.value)}
                    placeholder="Full name"
                    className="h-12 rounded-2xl pl-10 text-[13px]"
                  />
                </div>
              </Field>

              <Field label="Phone number" htmlFor="checkout-phone">
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600/70" />
                  <Input
                    id="checkout-phone"
                    required
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    placeholder="080 0000 0000"
                    className="h-12 rounded-2xl pl-10 text-[13px]"
                  />
                </div>
              </Field>

              <Field label="Delivery address" htmlFor="checkout-address" className="sm:col-span-2">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600/70" />
                  <Input
                    id="checkout-address"
                    required
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(event) => update("address", event.target.value)}
                    placeholder="Street, building or estate"
                    className="h-12 rounded-2xl pl-10 text-[13px]"
                  />
                </div>
              </Field>

              <Field label="City / area" htmlFor="checkout-city">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600/70" />
                  <Input
                    id="checkout-city"
                    required
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(event) => update("city", event.target.value)}
                    placeholder="Area or city"
                    className="h-12 rounded-2xl pl-10 text-[13px]"
                  />
                </div>
              </Field>

              <Field label="State" htmlFor="checkout-state">
                <div className="relative">
                  <Select
                    id="checkout-state"
                    value={form.state}
                    onChange={(event) => update("state", event.target.value)}
                    className="h-12 rounded-2xl pr-10 text-[13px]"
                  >
                    {STATES.map((state) => (
                      <option key={state}>{state}</option>
                    ))}
                  </Select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                </div>
              </Field>

              <Field label="Note (optional)" htmlFor="checkout-note" className="sm:col-span-2">
                <Textarea
                  id="checkout-note"
                  rows={3}
                  maxLength={500}
                  value={form.note}
                  onChange={(event) => update("note", event.target.value)}
                  placeholder="Any delivery detail we should know. For example, a gate code or the best time to call."
                  className="min-h-[96px] rounded-2xl text-[13px]"
                />
              </Field>
            </div>
          </section>

          <section className="relative overflow-hidden rounded-[1.75rem] border border-brand-900/10 bg-white p-5 shadow-[0_20px_60px_-50px_rgba(5,38,34,0.45)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">Safe payment with Paystack</h2>
                <p className="mt-1 text-[11px] leading-5 text-muted">
                  When you tap pay, Paystack opens a secure page for your card or bank transfer. We do not see or keep your card details.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[
                { icon: CreditCard, label: "Card or transfer", note: "Pay in naira" },
                { icon: ReceiptText, label: "Invoice ready", note: "After payment" },
                { icon: Package, label: "Track delivery", note: "In My orders" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper px-3 py-2.5">
                  <item.icon className="h-4 w-4 shrink-0 text-brand-600" />
                  <div>
                    <p className="text-[10px] font-bold">{item.label}</p>
                    <p className="text-[9px] text-muted">{item.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </form>

        <aside className="overflow-hidden rounded-[1.75rem] border border-brand-900/15 bg-white shadow-[0_30px_70px_-45px_rgba(10,59,53,0.55)] lg:sticky lg:top-24">
          <div className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-5 py-5 text-white">
            <span className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-sun-500/25 blur-3xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[8px] font-extrabold uppercase tracking-[0.18em] text-sun-300">Order summary</p>
                <p className="mt-1 font-display text-xl font-semibold tracking-tight">
                  {itemCount} item{itemCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-sun-300">
                <ShoppingBag className="h-5 w-5" />
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <ul className="space-y-2.5">
              {lines.map(({ product, quantity }) => {
                const lineTotal = product.price * quantity;
                return (
                  <li key={product.id} className="flex gap-3 rounded-2xl border border-line bg-paper/70 p-2.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white bg-gradient-to-br from-brand-50 via-white to-sun-50">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-1.5" />
                      ) : (
                        <ShoppingBag className="h-5 w-5 text-brand-700/50" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-[11px] font-semibold leading-4">{product.name}</p>
                          <p className="mt-0.5 truncate text-[9px] text-muted">
                            {formatNaira(product.price)} each · {productLabel(product)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuantity(product.id, 0, product.stockQuantity)}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-0.5 rounded-full border border-line bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() => setQuantity(product.id, quantity - 1, product.stockQuantity)}
                            className="flex h-6 w-6 items-center justify-center rounded-full text-muted transition hover:bg-brand-50 hover:text-brand-900"
                            aria-label={`Remove one ${product.name}`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-5 text-center text-[10px] font-bold tabular text-brand-900">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(product.id, quantity + 1, product.stockQuantity)}
                            disabled={quantity >= product.stockQuantity}
                            className="flex h-6 w-6 items-center justify-center rounded-full text-muted transition hover:bg-brand-50 hover:text-brand-900 disabled:opacity-35"
                            aria-label={`Add one ${product.name}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-[11px] font-bold tabular">{formatNaira(lineTotal)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-2 border-t border-dashed border-line pt-4 text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold tabular">{formatNaira(total)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Delivery</span>
                <span className="font-semibold text-brand-700">Arranged after payment</span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-3">
                <div>
                  <p className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-brand-700/70">Total to pay</p>
                  <p className="mt-0.5 text-[9px] text-muted">One secure Paystack payment</p>
                </div>
                <p className="font-display text-2xl font-bold tracking-tight text-brand-900 tabular">{formatNaira(total)}</p>
              </div>
            </div>

            {error ? (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3">
                <p className="flex items-start gap-2 text-[11px] font-bold text-red-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> We could not place your order.
                </p>
                <p className="mt-1.5 text-[10px] leading-5 text-red-700">{error}</p>
              </div>
            ) : null}

            <Button
              type="submit"
              form="marketplace-checkout-form"
              loading={submit.isPending}
              disabled={!lines.length}
              className="mt-4 h-12 w-full rounded-2xl text-sm shadow-teal"
            >
              <CreditCard className="h-4 w-4" /> Pay {formatNaira(total)} with Paystack
            </Button>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9px] text-muted">
              <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3 text-brand-600" /> Secure payment</span>
              <span className="text-line">·</span>
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-brand-600" /> Invoice after payment</span>
            </div>

            <p className="mt-4 rounded-2xl border border-line bg-paper px-3 py-2.5 text-center text-[9px] leading-5 text-muted">
              Need to change your order? Tap the back link, then edit your cart.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/portal/marketplace"
      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 transition hover:gap-2.5 hover:text-brand-900"
    >
      <ArrowLeft className="h-3.5 w-3.5" /> Back to marketplace
    </Link>
  );
}
