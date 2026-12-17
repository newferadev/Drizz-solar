import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Truck,
  X,
} from "lucide-react";
import { formatDate, formatDateTime, formatNaira } from "@solar/shared";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { apiErrorMessage, apiGet, apiPost, openProtectedPdf } from "@/lib/api";
import { MarketplaceProductCard, type MarketProduct } from "@/components/marketplace/product-card";
import { useMarketplaceCart } from "@/stores/marketplace-cart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  productId: string | null;
  name: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

interface HistoryEntry {
  status: string;
  at: string;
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
  paidAt: string | null;
  statusHistory: HistoryEntry[] | null;
  invoice: { id: string; number: string; status: string } | null;
  items: OrderItem[];
}

const categories = ["ALL", "INVERTER", "BATTERY", "PANEL", "MOUNTING", "CABLE", "ACCESSORY", "SERVICE", "OTHER"];
const PAGE_SIZE = 6;
const ORDER_PAGE_SIZE = 6;
const LIVE_REFRESH_MS = 8000;

const PRICE_BANDS = [
  { value: "ALL", label: "Any price" },
  { value: "UNDER_100K", label: "Under ₦100,000" },
  { value: "100K_500K", label: "₦100,000 – ₦500,000" },
  { value: "500K_1M", label: "₦500,000 – ₦1,000,000" },
  { value: "OVER_1M", label: "Over ₦1,000,000" },
] as const;

type PriceBand = (typeof PRICE_BANDS)[number]["value"];
type StockFilter = "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
type SortOption = "FEATURED" | "BEST_SELLING" | "TOP_RATED" | "NEWEST" | "PRICE_ASC" | "PRICE_DESC";

function inPriceBand(price: number, band: PriceBand) {
  if (band === "UNDER_100K") return price < 100000;
  if (band === "100K_500K") return price >= 100000 && price < 500000;
  if (band === "500K_1M") return price >= 500000 && price < 1000000;
  if (band === "OVER_1M") return price >= 1000000;
  return true;
}

const TIMELINE_STEPS = [
  { key: "PLACED", title: "Order placed", note: "We received your order." },
  { key: "PAID", title: "Payment confirmed", note: "Paystack confirmed your payment." },
  { key: "CONFIRMED", title: "Order confirmed", note: "Our team checked your order." },
  { key: "SHIPPED", title: "On the way", note: "Your order is moving to you." },
  { key: "DELIVERED", title: "Delivered", note: "Your order has arrived." },
] as const;

export function PortalMarketplacePage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const reference = params.get("reference");
  const orderParam = params.get("order");
  const verifiedOnce = useRef(false);
  const [verifyState, setVerifyState] = useState<"idle" | "checking" | "success" | "failed">("idle");
  const [payingId, setPayingId] = useState<string | null>(null);

  const [tab, setTab] = useState<"shop" | "orders">(reference || orderParam ? "orders" : "shop");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [brand, setBrand] = useState("ALL");
  const [priceBand, setPriceBand] = useState<PriceBand>("ALL");
  const [availability, setAvailability] = useState<StockFilter>("ALL");
  const [sort, setSort] = useState<SortOption>("FEATURED");
  const [mode, setMode] = useViewMode("portal-marketplace", "grid");
  const cart = useMarketplaceCart((state) => state.items);
  const cartAdd = useMarketplaceCart((state) => state.add);
  const cartSetQuantity = useMarketplaceCart((state) => state.setQuantity);

  const productsQuery = useQuery({
    queryKey: ["portal-marketplace-products"],
    queryFn: () => apiGet<{ items: MarketProduct[]; total: number }>("/customer/marketplace/products?limit=100"),
  });
  const ordersQuery = useQuery({
    queryKey: ["portal-marketplace-orders"],
    queryFn: () => apiGet<MarketplaceOrder[]>("/customer/marketplace/orders"),
    refetchInterval: LIVE_REFRESH_MS,
  });

  // Paystack sends the customer back here. Check the payment once, then clean the URL.
  useEffect(() => {
    if (!reference || verifiedOnce.current) return;
    verifiedOnce.current = true;
    setTab("orders");
    setVerifyState("checking");
    apiPost<{ status: string }>("/payments/verify", { reference })
      .then(() => {
        setVerifyState("success");
        toast.success("Payment confirmed. Your invoice is ready.");
        queryClient.invalidateQueries({ queryKey: ["portal-marketplace-orders"] });
        queryClient.invalidateQueries({ queryKey: ["portal-marketplace-products"] });
        queryClient.invalidateQueries({ queryKey: ["portal-invoices"] });
        queryClient.invalidateQueries({ queryKey: ["portal-payments"] });
        queryClient.invalidateQueries({ queryKey: ["portal-summary"] });
      })
      .catch((error) => {
        setVerifyState("failed");
        toast.error(apiErrorMessage(error));
      })
      .finally(() => {
        const next = new URLSearchParams(params);
        next.delete("reference");
        next.delete("order");
        setParams(next, { replace: true });
      });
  }, [reference, queryClient, params, setParams]);

  const payOrder = async (order: MarketplaceOrder) => {
    setPayingId(order.id);
    try {
      const data = await apiPost<{ authorizationUrl: string }>(`/customer/marketplace/orders/${order.id}/pay`);
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      toast.error(apiErrorMessage(error));
      setPayingId(null);
    }
  };

  const brands = useMemo(
    () =>
      Array.from(
        new Set(
          (productsQuery.data?.items ?? [])
            .map((product) => product.brand)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [productsQuery.data],
  );

  const products = useMemo(() => {
    const all = productsQuery.data?.items ?? [];
    const term = search.trim().toLowerCase();
    const filtered = all.filter((product) => {
      if (category !== "ALL" && product.category !== category) return false;
      if (brand !== "ALL" && product.brand !== brand) return false;
      if (!inPriceBand(product.price, priceBand)) return false;
      if (availability === "IN_STOCK" && product.stockQuantity <= 0) return false;
      if (availability === "LOW_STOCK" && !(product.stockQuantity > 0 && product.stockQuantity <= 5)) return false;
      if (availability === "OUT_OF_STOCK" && product.stockQuantity > 0) return false;
      if (!term) return true;
      return `${product.name} ${product.brand ?? ""} ${product.description ?? ""} ${product.category}`.toLowerCase().includes(term);
    });

    if (sort === "FEATURED") return filtered;
    const sorted = [...filtered];
    if (sort === "PRICE_ASC") sorted.sort((a, b) => a.price - b.price);
    if (sort === "PRICE_DESC") sorted.sort((a, b) => b.price - a.price);
    if (sort === "BEST_SELLING") sorted.sort((a, b) => (b.unitsSold ?? 0) - (a.unitsSold ?? 0));
    if (sort === "TOP_RATED") {
      sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
    }
    if (sort === "NEWEST") {
      sorted.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
    }
    return sorted;
  }, [productsQuery.data, search, category, brand, priceBand, availability, sort]);

  const productPager = usePagination(products, PAGE_SIZE);
  const orderPager = usePagination(ordersQuery.data, ORDER_PAGE_SIZE);

  const activeFilterCount = [
    category !== "ALL",
    brand !== "ALL",
    priceBand !== "ALL",
    availability !== "ALL",
    sort !== "FEATURED",
  ].filter(Boolean).length;
  const hasActiveQuery = activeFilterCount > 0 || search.trim().length > 0;
  const clearFilters = () => {
    setSearch("");
    setCategory("ALL");
    setBrand("ALL");
    setPriceBand("ALL");
    setAvailability("ALL");
    setSort("FEATURED");
    productPager.setPage(1);
  };

  const cartCount = useMemo(
    () =>
      Object.entries(cart).reduce((sum, [productId, quantity]) => {
        const product = productsQuery.data?.items.find((item) => item.id === productId);
        return product ? sum + quantity : sum;
      }, 0),
    [cart, productsQuery.data],
  );

  const addToCart = (product: MarketProduct, amount = 1) => {
    cartAdd(product.id, product.stockQuantity, amount);
  };
  const setQuantity = (productId: string, quantity: number) => {
    const product = productsQuery.data?.items.find((item) => item.id === productId);
    cartSetQuantity(productId, quantity, product?.stockQuantity ?? quantity);
  };

  // Best sellers are the top three products by paid units sold. No invented badges.
  const bestSellerIds = useMemo(() => {
    const all = productsQuery.data?.items ?? [];
    return new Set(
      [...all]
        .filter((item) => (item.unitsSold ?? 0) > 0)
        .sort((a, b) => (b.unitsSold ?? 0) - (a.unitsSold ?? 0))
        .slice(0, 3)
        .map((item) => item.id),
    );
  }, [productsQuery.data]);

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Shop"
        title="Marketplace"
        description="Buy accessories and products we keep in stock. Pay with Paystack at checkout. Then follow your order here."
        actions={
          <Button size="sm" variant={tab === "shop" ? "primary" : "secondary"} onClick={() => navigate("/portal/marketplace/checkout")} disabled={!cartCount}>
            <ShoppingCart className="h-3.5 w-3.5" /> Cart {cartCount ? `(${cartCount})` : ""}
          </Button>
        }
      />

      {verifyState !== "idle" ? (
        <div className={cn("mb-4 flex items-start gap-3 rounded-2xl border p-4", verifyState === "success" ? "border-emerald-200 bg-emerald-50" : verifyState === "failed" ? "border-red-200 bg-red-50" : "border-line bg-white")}>
          {verifyState === "checking" ? <Loader2 className="h-5 w-5 animate-spin text-brand-700" /> : verifyState === "success" ? <CheckCircle2 className="h-5 w-5 text-emerald-700" /> : <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />}
          <div>
            <p className="text-xs font-bold">
              {verifyState === "checking" ? "Checking your payment" : verifyState === "success" ? "Payment confirmed" : "We could not confirm this payment yet"}
            </p>
            <p className="mt-1 text-[10px] leading-5 text-muted">
              {verifyState === "checking"
                ? "We are checking your payment with Paystack now."
                : verifyState === "success"
                  ? "Your invoice is ready below and in your Invoices page."
                  : "If money left your account, contact us with the payment reference. We will check it."}
            </p>
          </div>
        </div>
      ) : null}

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
          <div className="mb-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    productPager.setPage(1);
                  }}
                  placeholder="Search products or brands"
                  className="h-9 pl-9 text-xs"
                />
              </div>
              <ViewToggle mode={mode} onChange={setMode} />
            </div>

            <div role="group" aria-label="Product filters" className="rounded-2xl border border-line bg-white p-3 shadow-[0_10px_30px_-24px_rgba(5,38,34,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-700">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                  {activeFilterCount ? (
                    <span className="rounded-full bg-brand-900 px-1.5 py-0.5 text-[8px] font-bold text-white">{activeFilterCount}</span>
                  ) : null}
                </p>
                {hasActiveQuery ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-muted transition hover:text-brand-800"
                  >
                    <X className="h-3 w-3" /> Clear all
                  </button>
                ) : null}
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <Select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    productPager.setPage(1);
                  }}
                  className="h-9 text-[11px]"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>{item === "ALL" ? "All categories" : item.toLowerCase()}</option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by brand"
                  value={brand}
                  onChange={(event) => {
                    setBrand(event.target.value);
                    productPager.setPage(1);
                  }}
                  className="h-9 text-[11px]"
                >
                  <option value="ALL">All brands</option>
                  {brands.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by price"
                  value={priceBand}
                  onChange={(event) => {
                    setPriceBand(event.target.value as PriceBand);
                    productPager.setPage(1);
                  }}
                  className="h-9 text-[11px]"
                >
                  {PRICE_BANDS.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter by stock"
                  value={availability}
                  onChange={(event) => {
                    setAvailability(event.target.value as StockFilter);
                    productPager.setPage(1);
                  }}
                  className="h-9 text-[11px]"
                >
                  <option value="ALL">Any stock</option>
                  <option value="IN_STOCK">In stock</option>
                  <option value="LOW_STOCK">Low stock (5 or less)</option>
                  <option value="OUT_OF_STOCK">Out of stock</option>
                </Select>
                <Select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as SortOption);
                    productPager.setPage(1);
                  }}
                  className="h-9 text-[11px]"
                >
                  <option value="FEATURED">Sort: Featured</option>
                  <option value="BEST_SELLING">Best selling</option>
                  <option value="TOP_RATED">Top rated</option>
                  <option value="NEWEST">Newest first</option>
                  <option value="PRICE_ASC">Price: low to high</option>
                  <option value="PRICE_DESC">Price: high to low</option>
                </Select>
              </div>
            </div>
          </div>

          {productsQuery.isLoading ? <Skeleton className="h-72" /> : productsQuery.isError ? <ErrorState onRetry={() => productsQuery.refetch()} /> : !products.length ? (
            <EmptyState
              title="No products found"
              description="No products match your search or filters. Try a different word, or clear a filter."
              icon={ShoppingBag}
              actionLabel={hasActiveQuery ? "Clear filters" : undefined}
              onAction={hasActiveQuery ? clearFilters : undefined}
            />
          ) : (
            <>
              <div className={mode === "grid" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "space-y-3"}>
                {productPager.pageItems.map((product) => (
                  <MarketplaceProductCard
                    key={product.id}
                    product={product}
                    mode={mode}
                    bestSeller={bestSellerIds.has(product.id)}
                    quantity={cart[product.id] ?? 0}
                    onAdd={() => addToCart(product)}
                    onSetQuantity={(quantity) => setQuantity(product.id, quantity)}
                  />
                ))}
              </div>
              <Pagination page={productPager.page} totalPages={productPager.totalPages} total={productPager.total} pageSize={PAGE_SIZE} onPageChange={productPager.setPage} alwaysShowControls />
            </>
          )}

        </>
      ) : (
        <>
          {ordersQuery.isLoading ? <Skeleton className="h-72" /> : ordersQuery.isError ? <ErrorState onRetry={() => ordersQuery.refetch()} /> : !ordersQuery.data?.length ? (
            <EmptyState title="No orders yet" description="When you send an order from the marketplace, it will appear here with its status." actionLabel="Go to shop" onAction={() => setTab("shop")} icon={Package} />
          ) : (
            <>
              <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold text-muted">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                </span>
                Live updates. This page updates on its own.
              </p>
              <div className="space-y-4">
                {orderPager.pageItems.map((order) => (
                  <OrderCard key={order.id} order={order} paying={payingId === order.id} onPay={() => void payOrder(order)} />
                ))}
              </div>
              <Pagination page={orderPager.page} totalPages={orderPager.totalPages} total={orderPager.total} pageSize={ORDER_PAGE_SIZE} onPageChange={orderPager.setPage} alwaysShowControls />
            </>
          )}
        </>
      )}

    </div>
  );
}

function OrderCard({ order, paying, onPay }: { order: MarketplaceOrder; paying: boolean; onPay: () => void }) {
  const [trackOpen, setTrackOpen] = useState(false);
  const paid = Boolean(order.paidAt || order.invoice);
  const cancelled = order.status === "CANCELLED";
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-base font-semibold tracking-tight">{order.reference}</p>
            <StatusBadge status={order.status} />
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider",
                paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
              )}
            >
              {paid ? "Paid" : "Unpaid"}
            </span>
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

      {!paid && !cancelled ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sun-500/25 bg-sun-500/[0.08] p-3">
          <p className="text-[10px] leading-5 text-ink/70">This order is not paid yet. Pay now to start delivery.</p>
          <Button size="sm" loading={paying} onClick={onPay}>
            <CreditCard className="h-3.5 w-3.5" /> Pay now
          </Button>
        </div>
      ) : null}

      {order.invoice ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5">
          <div>
            <p className="text-[10px] font-semibold text-ink">Invoice {order.invoice.number}</p>
            <p className="mt-0.5 text-[9px] text-muted">Paid {order.paidAt ? formatDate(order.paidAt) : ""} · Download or view it in your Invoices page.</p>
          </div>
          <button
            type="button"
            onClick={() => void openProtectedPdf(`/documents/invoices/${order.invoice!.id}.pdf`).catch((error) => toast.error(apiErrorMessage(error)))}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-bold text-brand-800 transition hover:border-brand-900/30"
          >
            <Download className="h-3 w-3" /> Invoice PDF
          </button>
        </div>
      ) : null}

      <div className="mt-4 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => setTrackOpen((value) => !value)}
          aria-expanded={trackOpen}
          aria-controls={`order-timeline-${order.id}`}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-brand-700/20 bg-brand-50 px-4 text-[10px] font-bold text-brand-800 transition hover:border-brand-700/40 hover:bg-brand-100"
        >
          <Truck className="h-3.5 w-3.5 text-brand-600" /> Track your order
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", trackOpen && "rotate-180")} />
        </button>
        {trackOpen ? (
          <div id={`order-timeline-${order.id}`}>
            <FulfilmentTimeline order={order} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FulfilmentTimeline({ order }: { order: MarketplaceOrder }) {
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const timeFor = (key: string): string | null => {
    if (key === "PLACED") return order.createdAt;
    if (key === "PAID") return order.paidAt ?? history.find((entry) => entry.status === "PAID")?.at ?? null;
    const entries = history.filter((entry) => entry.status === key);
    return entries.length ? entries[entries.length - 1]!.at : null;
  };
  const cancelled = order.status === "CANCELLED";
  const times = TIMELINE_STEPS.map((step) => ({ ...step, at: cancelled && step.key !== "PLACED" ? null : timeFor(step.key) }));
  const firstOpen = times.findIndex((step) => !step.at);

  return (
    <div className="mt-3 rounded-2xl border border-line bg-paper p-3">
      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">Order progress</p>
      {cancelled ? (
        <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[10px] text-red-700">This order was cancelled. Talk to us if you need help.</p>
      ) : null}
      <ol className="mt-3 space-y-0">
        {times.map((step, index) => {
          const done = Boolean(step.at);
          const current = !cancelled && !done && index === firstOpen;
          const last = index === times.length - 1;
          return (
            <li key={step.key} className="relative flex gap-3 pb-3 last:pb-0">
              {!last ? (
                <span
                  aria-hidden
                  className={cn("absolute left-[9px] top-5 h-[calc(100%-16px)] w-0.5 rounded-full", done ? "bg-brand-600" : "bg-line")}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                  done && "border-brand-600 bg-brand-600 text-white",
                  current && "border-sun-500 bg-sun-500/15 text-sun-700",
                  !done && !current && "border-line bg-white text-muted",
                )}
                aria-hidden
              >
                {done ? <CheckCircle2 className="h-3 w-3" /> : current ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sun-600" /> : <span className="h-1.5 w-1.5 rounded-full bg-line" />}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn("text-[11px] font-semibold", done || current ? "text-ink" : "text-muted")}>
                    {step.title}
                    {current ? <span className="ml-2 rounded-full bg-sun-500/15 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-sun-700">Now</span> : null}
                  </p>
                  {step.at ? <span className="text-[9px] text-muted">{formatDateTime(step.at)}</span> : null}
                </div>
                <p className={cn("mt-0.5 text-[9px] leading-4", done || current ? "text-muted" : "text-muted/60")}>
                  {step.key === "PAID" && !done ? (order.status === "CANCELLED" ? "" : "Waiting for payment.") : step.note}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

