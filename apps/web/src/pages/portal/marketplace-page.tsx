import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Package, Plus, Search, ShoppingBag, ShoppingCart, Store, Trash2 } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { apiErrorMessage, apiGet, apiPost } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface MarketProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  warrantyMonths: number | null;
  imageUrl: string | null;
}

interface OrderItem {
  id: string;
  productId: string | null;
  name: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

interface MarketplaceOrder {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  note: string | null;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

const categories = ["ALL", "INVERTER", "BATTERY", "PANEL", "MOUNTING", "CABLE", "ACCESSORY", "SERVICE", "OTHER"];
const PAGE_SIZE = 9;

export function PortalMarketplacePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [tab, setTab] = useState<"shop" | "orders">("shop");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [mode, setMode] = useViewMode("portal-marketplace", "grid");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const productsQuery = useQuery({
    queryKey: ["portal-marketplace-products"],
    queryFn: () => apiGet<{ items: MarketProduct[]; total: number }>("/customer/marketplace/products?limit=100"),
  });
  const ordersQuery = useQuery({
    queryKey: ["portal-marketplace-orders"],
    queryFn: () => apiGet<MarketplaceOrder[]>("/customer/marketplace/orders"),
  });

  const products = useMemo(() => {
    const all = productsQuery.data?.items ?? [];
    const term = search.trim().toLowerCase();
    return all.filter((product) => {
      if (category !== "ALL" && product.category !== category) return false;
      if (!term) return true;
      return `${product.name} ${product.brand ?? ""} ${product.description ?? ""}`.toLowerCase().includes(term);
    });
  }, [productsQuery.data, search, category]);

  const productPager = usePagination(products, PAGE_SIZE);
  const orderPager = usePagination(ordersQuery.data, 6);

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([productId, quantity]) => {
          const product = productsQuery.data?.items.find((item) => item.id === productId);
          return product ? { product, quantity } : null;
        })
        .filter((line): line is { product: MarketProduct; quantity: number } => Boolean(line)),
    [cart, productsQuery.data],
  );
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  const addToCart = (product: MarketProduct, amount = 1) => {
    setCart((current) => {
      const next = Math.min(product.stockQuantity, (current[product.id] ?? 0) + amount);
      if (next <= 0) return current;
      return { ...current, [product.id]: next };
    });
  };
  const setQuantity = (productId: string, quantity: number) => {
    setCart((current) => {
      if (quantity <= 0) {
        const { [productId]: _removed, ...rest } = current;
        return rest;
      }
      const product = productsQuery.data?.items.find((item) => item.id === productId);
      return { ...current, [productId]: Math.min(product?.stockQuantity ?? quantity, quantity) };
    });
  };

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Shop"
        title="Marketplace"
        description="Buy accessories and products we keep in stock. Add items to your cart and send your order. Our team will call you to confirm delivery."
        actions={
          <Button size="sm" variant={tab === "shop" ? "primary" : "secondary"} onClick={() => { setTab("shop"); setCheckoutOpen(true); }} disabled={!cartCount}>
            <ShoppingCart className="h-3.5 w-3.5" /> Cart {cartCount ? `(${cartCount})` : ""}
          </Button>
        }
      />

      <div className="mb-4 inline-flex items-center rounded-full border border-line bg-white p-1">
        <button type="button" onClick={() => setTab("shop")} className={cn("flex h-8 items-center gap-1.5 rounded-full px-4 text-[11px] font-bold transition", tab === "shop" ? "bg-brand-900 text-white" : "text-muted hover:text-brand-800")}>
          <Store className="h-3.5 w-3.5" /> Shop
        </button>
        <button type="button" onClick={() => setTab("orders")} className={cn("flex h-8 items-center gap-1.5 rounded-full px-4 text-[11px] font-bold transition", tab === "orders" ? "bg-brand-900 text-white" : "text-muted hover:text-brand-800")}>
          <Package className="h-3.5 w-3.5" /> My orders
        </button>
      </div>

      {tab === "shop" ? (
        <>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products or brands" className="h-9 pl-9 text-xs" />
            </div>
            <Select value={category} onChange={(event) => setCategory(event.target.value)} className="h-9 text-xs sm:w-44">
              {categories.map((item) => <option key={item} value={item}>{item === "ALL" ? "All categories" : item.toLowerCase()}</option>)}
            </Select>
            <ViewToggle mode={mode} onChange={setMode} />
          </div>

          {productsQuery.isLoading ? <Skeleton className="h-72" /> : productsQuery.isError ? <ErrorState onRetry={() => productsQuery.refetch()} /> : !products.length ? (
            <EmptyState title="No products found" description="No products match your search. Try a different word or category." icon={ShoppingBag} />
          ) : (
            <>
              <div className={mode === "grid" ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
                {productPager.pageItems.map((product) => {
                  const inCart = cart[product.id] ?? 0;
                  const soldOut = product.stockQuantity <= 0;
                  return (
                    <div key={product.id} className={cn("rounded-2xl border border-line bg-white p-4", mode === "list" && "flex flex-col gap-4 sm:flex-row sm:items-center")}>
                      <div className={cn("flex h-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-canvas", mode === "grid" ? "w-full" : "w-full sm:w-36")}>
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <ShoppingBag className="h-7 w-7 text-brand-700/40" />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{product.category.toLowerCase()}{product.brand ? ` · ${product.brand}` : ""}</p>
                            <h2 className="mt-1 font-display text-base font-semibold tracking-tight">{product.name}</h2>
                          </div>
                          <p className="shrink-0 text-sm font-bold tabular">{formatNaira(product.price)}</p>
                        </div>
                        {product.description ? <p className="mt-1.5 line-clamp-2 text-[10px] leading-5 text-muted">{product.description}</p> : null}
                        <p className="mt-1 text-[9px] text-muted">
                          {soldOut ? "Out of stock" : product.stockQuantity <= 5 ? `Only ${product.stockQuantity} left` : "In stock"}
                          {product.warrantyMonths ? ` · ${product.warrantyMonths} month warranty` : ""}
                        </p>
                        <div className="mt-3">
                          {inCart > 0 ? (
                            <div className="inline-flex items-center gap-1 rounded-full border border-line bg-white p-1">
                              <button type="button" onClick={() => setQuantity(product.id, inCart - 1)} className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-brand-900" aria-label={`Remove one ${product.name}`}><Minus className="h-3 w-3" /></button>
                              <span className="min-w-6 text-center text-[11px] font-bold tabular">{inCart}</span>
                              <button type="button" onClick={() => addToCart(product)} className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-brand-900" aria-label={`Add one ${product.name}`}><Plus className="h-3 w-3" /></button>
                            </div>
                          ) : (
                            <Button size="sm" variant="secondary" disabled={soldOut} onClick={() => addToCart(product)}>
                              <ShoppingCart className="h-3.5 w-3.5" /> {soldOut ? "Out of stock" : "Add to cart"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination page={productPager.page} totalPages={productPager.totalPages} total={productPager.total} pageSize={PAGE_SIZE} onPageChange={productPager.setPage} />
            </>
          )}

          {cartCount > 0 ? (
            <SectionCard title="Your cart" description={`${cartCount} item${cartCount === 1 ? "" : "s"}`} className="mt-5">
              <div className="space-y-2">
                {cartLines.map(({ product, quantity }) => (
                  <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="text-[11px] font-semibold">{product.name}</p>
                      <p className="mt-0.5 text-[9px] text-muted">{formatNaira(product.price)} each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-1 rounded-full border border-line p-1">
                        <button type="button" onClick={() => setQuantity(product.id, quantity - 1)} className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:text-brand-900" aria-label="Remove one"><Minus className="h-3 w-3" /></button>
                        <span className="min-w-5 text-center text-[10px] font-bold tabular">{quantity}</span>
                        <button type="button" onClick={() => addToCart(product)} className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:text-brand-900" aria-label="Add one"><Plus className="h-3 w-3" /></button>
                      </div>
                      <span className="w-20 text-right text-[11px] font-bold tabular">{formatNaira(product.price * quantity)}</span>
                      <button type="button" onClick={() => setQuantity(product.id, 0)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted hover:text-red-600" aria-label={`Remove ${product.name}`}><Trash2 className="h-3 w-3" /></button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-sm font-bold">Total: <span className="tabular">{formatNaira(cartTotal)}</span></p>
                <Button size="sm" onClick={() => setCheckoutOpen(true)}>Send order</Button>
              </div>
            </SectionCard>
          ) : null}
        </>
      ) : (
        <>
          {ordersQuery.isLoading ? <Skeleton className="h-72" /> : ordersQuery.isError ? <ErrorState onRetry={() => ordersQuery.refetch()} /> : !ordersQuery.data?.length ? (
            <EmptyState title="No orders yet" description="When you send an order from the marketplace, it will appear here with its status." actionLabel="Go to shop" onAction={() => setTab("shop")} icon={Package} />
          ) : (
            <>
              <div className="space-y-3">
                {orderPager.pageItems.map((order) => (
                  <div key={order.id} className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-base font-semibold tracking-tight">{order.reference}</p>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="mt-1 text-[10px] text-muted">Sent {formatDate(order.createdAt)} · {order.items.length} item(s)</p>
                      </div>
                      <p className="text-sm font-bold tabular">{formatNaira(order.total)}</p>
                    </div>
                    <div className="mt-3 space-y-1 border-t border-line pt-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-[10px]">
                          <span className="text-muted">{item.quantity} × {item.name}</span>
                          <span className="font-semibold tabular">{formatNaira(item.total)}</span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[9px] text-muted">Deliver to: {order.customerName}, {order.phone} · {order.address}, {order.city}, {order.state}</p>
                    {order.note ? <p className="mt-1 text-[9px] text-muted">Note: {order.note}</p> : null}
                  </div>
                ))}
              </div>
              <Pagination page={orderPager.page} totalPages={orderPager.totalPages} total={orderPager.total} pageSize={6} onPageChange={orderPager.setPage} />
            </>
          )}
        </>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        lines={cartLines}
        total={cartTotal}
        defaultName={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()}
        defaultPhone={user?.phone ?? ""}
        defaultAddress={user?.profile?.address ?? ""}
        defaultCity={user?.profile?.city ?? ""}
        defaultState={user?.profile?.state ?? "Lagos"}
        onDone={() => {
          setCart({});
          queryClient.invalidateQueries({ queryKey: ["portal-marketplace-orders"] });
          queryClient.invalidateQueries({ queryKey: ["portal-marketplace-products"] });
          setTab("orders");
        }}
      />
    </div>
  );
}

function CheckoutModal({
  open,
  onOpenChange,
  lines,
  total,
  defaultName,
  defaultPhone,
  defaultAddress,
  defaultCity,
  defaultState,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: Array<{ product: MarketProduct; quantity: number }>;
  total: number;
  defaultName: string;
  defaultPhone: string;
  defaultAddress: string;
  defaultCity: string;
  defaultState: string;
  onDone: () => void;
}) {
  const [form, setForm] = useState({ customerName: defaultName, phone: defaultPhone, address: defaultAddress, city: defaultCity, state: defaultState, note: "" });
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () =>
      apiPost("/customer/marketplace/orders", {
        ...form,
        items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
      }),
    onSuccess: () => {
      toast.success("Order sent. Our team will contact you to confirm delivery.");
      onOpenChange(false);
      onDone();
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Send your order" description="Tell us where to deliver. We will call you to confirm the order and the delivery cost." size="lg">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          submit.mutate();
        }}
        className="space-y-4"
      >
        <div className="rounded-xl border border-line bg-white p-3">
          {lines.map((line) => (
            <div key={line.product.id} className="flex justify-between py-1 text-[11px]">
              <span>{line.quantity} × {line.product.name}</span>
              <span className="font-semibold tabular">{formatNaira(line.product.price * line.quantity)}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-line pt-2 text-xs font-bold">
            <span>Total</span><span className="tabular">{formatNaira(total)}</span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name of receiver" htmlFor="order-name"><Input id="order-name" required value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></Field>
          <Field label="Phone number" htmlFor="order-phone"><Input id="order-phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
        </div>
        <Field label="Delivery address" htmlFor="order-address"><Input id="order-address" required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Street, building or estate" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="City / area" htmlFor="order-city"><Input id="order-city" required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></Field>
          <Field label="State" htmlFor="order-state">
            <Select id="order-state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>
              {["Lagos", "Ogun", "Oyo", "Osun", "Ondo", "Ekiti", "FCT — Abuja", "Rivers", "Enugu", "Anambra", "Delta", "Edo", "Other"].map((state) => <option key={state}>{state}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Note (optional)" htmlFor="order-note"><Textarea id="order-note" rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Any delivery detail we should know" /></Field>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" loading={submit.isPending} disabled={!lines.length}>Send order</Button>
        </div>
      </form>
    </Modal>
  );
}
