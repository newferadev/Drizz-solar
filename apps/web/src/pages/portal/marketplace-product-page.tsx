import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquarePlus,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { BadgeCheck } from "lucide-react";
import { SectionCard } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState, Skeleton } from "@/components/ui/states";
import {
  Badges,
  CartControls,
  MarketplaceProductCard,
  Stars,
  StockPill,
  isNewProduct,
  type MarketProduct,
} from "@/components/marketplace/product-card";
import { apiErrorMessage, apiGet, apiPost } from "@/lib/api";
import { useMarketplaceCart } from "@/stores/marketplace-cart";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ProductReview {
  id: string;
  name: string;
  rating: number;
  title: string;
  content: string;
  createdAt: string;
}

interface ProductDetail extends MarketProduct {
  specs: Record<string, unknown> | null;
  unitsSold: number;
  rating: number | null;
  ratingCount: number;
  reviews: ProductReview[];
}

const CATEGORY_GLOW: Record<string, string> = {
  INVERTER: "from-brand-100 via-white to-brand-50",
  BATTERY: "from-emerald-100 via-white to-teal-50",
  PANEL: "from-amber-100 via-white to-orange-50",
  MOUNTING: "from-slate-200 via-white to-slate-50",
  CABLE: "from-orange-100 via-white to-amber-50",
  ACCESSORY: "from-sky-100 via-white to-cyan-50",
  SERVICE: "from-violet-100 via-white to-indigo-50",
  OTHER: "from-brand-100 via-white to-canvas",
};

export function PortalMarketplaceProductPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const cart = useMarketplaceCart((state) => state.items);
  const cartAdd = useMarketplaceCart((state) => state.add);
  const cartSetQuantity = useMarketplaceCart((state) => state.setQuantity);

  const detailQuery = useQuery({
    queryKey: ["portal-marketplace-product", id],
    queryFn: () => apiGet<ProductDetail>(`/customer/marketplace/products/${id}`),
    enabled: Boolean(id),
  });
  const productsQuery = useQuery({
    queryKey: ["portal-marketplace-products"],
    queryFn: () => apiGet<{ items: MarketProduct[]; total: number }>("/customer/marketplace/products?limit=100"),
  });

  const product = detailQuery.data;
  const quantity = product ? cart[product.id] ?? 0 : 0;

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

  const related = useMemo(() => {
    if (!product) return [];
    const all = productsQuery.data?.items ?? [];
    const sameCategory = all.filter((item) => item.id !== product.id && item.category === product.category);
    const others = all.filter((item) => item.id !== product.id && item.category !== product.category);
    return [...sameCategory, ...others].slice(0, 3);
  }, [product, productsQuery.data]);

  if (detailQuery.isLoading) return <Skeleton className="h-[560px]" />;
  if (detailQuery.isError || !product) {
    return (
      <div>
        <Link to="/portal/marketplace" className="mb-4 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 hover:text-brand-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to marketplace
        </Link>
        <ErrorState onRetry={() => detailQuery.refetch()} />
      </div>
    );
  }

  const glow = CATEGORY_GLOW[product.category] ?? CATEGORY_GLOW.OTHER!;
  const specs = product.specs && typeof product.specs === "object" && !Array.isArray(product.specs) ? Object.entries(product.specs) : [];
  const soldOut = product.stockQuantity <= 0;

  return (
    <div className="space-y-6">
      <Link to="/portal/marketplace" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 transition hover:gap-2.5 hover:text-brand-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to marketplace
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        <div className={cn("relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br shadow-[0_30px_70px_-45px_rgba(10,124,110,0.6)]", glow)}>
          <Badges product={product} bestSeller={bestSellerIds.has(product.id)} />
          <div className="flex aspect-square w-full items-center justify-center p-6 sm:p-10">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain drop-shadow-[0_20px_30px_rgba(10,124,110,0.18)]" />
            ) : (
              <div className="flex flex-col items-center gap-3 text-brand-700/60">
                <ShoppingBag className="h-16 w-16" />
                <p className="text-[10px] font-bold uppercase tracking-[0.18em]">Drizz Solar marketplace</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/70 bg-white/70 px-5 py-3 backdrop-blur">
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ink/70"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Real stock</span>
            <span className="text-line">·</span>
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ink/70"><ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Paystack checkout</span>
            <span className="text-line">·</span>
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-ink/70"><Truck className="h-3.5 w-3.5 text-brand-600" /> Delivery in Lagos and beyond</span>
          </div>
        </div>

        <div className="flex flex-col rounded-[2rem] border border-line bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-900 px-3 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-white">
              {product.category.toLowerCase()}
            </span>
            {product.brand ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-[9px] font-bold text-ink/70">
                <BadgeCheck className="h-3 w-3 text-brand-600" /> {product.brand}
              </span>
            ) : null}
            {isNewProduct(product) ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[9px] font-bold text-brand-800">
                <Sparkles className="h-3 w-3" /> New arrival
              </span>
            ) : null}
            {bestSellerIds.has(product.id) ? (
              <span className="rounded-full bg-gradient-to-r from-orange-600 to-sun-500 px-2.5 py-1 text-[9px] font-bold text-white">Best seller</span>
            ) : null}
          </div>

          <h1 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {product.rating !== null && product.ratingCount > 0 ? (
              <span className="inline-flex items-center gap-2 text-[11px] text-muted">
                <Stars rating={product.rating} size="md" />
                <span className="font-bold text-ink">{product.rating.toFixed(1)}</span>
                <span>({product.ratingCount} review{product.ratingCount === 1 ? "" : "s"})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-[11px] text-muted">
                <Stars rating={null} size="md" /> No reviews yet
              </span>
            )}
            {(product.unitsSold ?? 0) > 0 ? (
              <span className="text-[10px] font-semibold text-brand-700">{product.unitsSold} sold</span>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-canvas p-4">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-muted">Price</p>
              <p className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-900 tabular">{formatNaira(product.price)}</p>
            </div>
            <StockPill stockQuantity={product.stockQuantity} />
          </div>

          {product.description ? (
            <p className="mt-5 whitespace-pre-line text-[12px] leading-6 text-ink/75">{product.description}</p>
          ) : (
            <p className="mt-5 text-[12px] leading-6 text-muted">No description yet. Talk to our team if you need more detail on this product.</p>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              {soldOut ? (
                <span className="rounded-full bg-canvas px-4 py-2 text-[11px] font-bold text-muted">Out of stock</span>
              ) : (
                <CartControls
                  product={product}
                  quantity={quantity}
                  onAdd={() => cartAdd(product.id, product.stockQuantity)}
                  onSetQuantity={(next) => cartSetQuantity(product.id, next, product.stockQuantity)}
                  className="h-10"
                />
              )}
            </div>
            <Link
              to="/portal/marketplace/checkout"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 text-[10px] font-bold text-brand-800 transition hover:border-brand-700/30 hover:bg-brand-50"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Go to cart and checkout
            </Link>
          </div>

          <div className="mt-5 grid gap-2 border-t border-line pt-4 text-[10px] text-muted sm:grid-cols-2">
            {product.warrantyMonths ? (
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> {product.warrantyMonths} month warranty</p>
            ) : null}
            <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Invoice sent after payment</p>
            <p className="flex items-center gap-2"><Truck className="h-3.5 w-3.5 text-brand-600" /> Track your order in the portal</p>
            <p className="flex items-center gap-2"><Star className="h-3.5 w-3.5 text-brand-600" /> Real reviews from buyers</p>
          </div>
        </div>
      </div>

      {specs.length ? (
        <SectionCard title="Product details" description="Key facts from the product record.">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {specs.map(([key, value]) => (
              <div key={key} className="rounded-xl border border-line bg-canvas px-3 py-2.5">
                <dt className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted">{key.replaceAll("_", " ")}</dt>
                <dd className="mt-1 text-[11px] font-semibold text-ink">{typeof value === "object" ? JSON.stringify(value) : String(value)}</dd>
              </div>
            ))}
          </dl>
        </SectionCard>
      ) : null}

      <SectionCard title="Customer reviews" description="Only reviews our team has checked show here. Ratings come from real buyers.">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            {product.reviews.length ? (
              product.reviews.map((review) => (
                <div key={review.id} className="rounded-2xl border border-line bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-900 text-[9px] font-bold uppercase text-white">
                        {review.name.slice(0, 1)}
                      </span>
                      <div>
                        <p className="text-[10px] font-bold">{review.name}</p>
                        <p className="text-[8px] text-muted">{formatDate(review.createdAt)}</p>
                      </div>
                    </div>
                    <Stars rating={review.rating} />
                  </div>
                  <p className="mt-2.5 text-[11px] font-semibold">{review.title}</p>
                  <p className="mt-1 text-[10px] leading-5 text-muted">{review.content}</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-canvas px-4 py-10 text-center">
                <MessageSquarePlus className="h-6 w-6 text-brand-700/50" />
                <p className="mt-2 text-[11px] font-semibold">No reviews yet</p>
                <p className="mt-1 max-w-xs text-[10px] leading-5 text-muted">Bought this product? Share your experience. Your review will help other customers.</p>
              </div>
            )}
          </div>
          <ReviewForm productId={product.id} />
        </div>
      </SectionCard>

      {related.length ? (
        <div>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-brand-600">Keep exploring</p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">You may also like</h2>
            </div>
            <Link to="/portal/marketplace" className="text-[10px] font-bold text-brand-700 hover:text-brand-900">See all products</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <MarketplaceProductCard
                key={item.id}
                product={item}
                bestSeller={bestSellerIds.has(item.id)}
                quantity={cart[item.id] ?? 0}
                onAdd={() => cartAdd(item.id, item.stockQuantity)}
                onSetQuantity={(next) => cartSetQuantity(item.id, next, item.stockQuantity)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ReviewForm({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ rating: 0, title: "", content: "" });
  const [error, setError] = useState<string | null>(null);
  const submit = useMutation({
    mutationFn: () => apiPost(`/customer/marketplace/products/${productId}/reviews`, form),
    onSuccess: () => {
      toast.success("Review sent. Our team will check it before it shows.");
      setForm({ rating: 0, title: "", content: "" });
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["portal-marketplace-product", productId] });
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.rating) {
          setError("Pick a star rating first.");
          return;
        }
        setError(null);
        submit.mutate();
      }}
      className="rounded-2xl border border-line bg-white p-4"
    >
      <p className="font-display text-sm font-semibold tracking-tight">Write a review</p>
      <p className="mt-1 text-[9px] leading-4 text-muted">Your first name and last initial will show. We check every review before it appears.</p>
      <div className="mt-3">
        <p className="mb-1.5 text-[10px] font-semibold">Your rating</p>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setForm({ ...form, rating: value })}
              className="rounded-md p-0.5 transition hover:scale-110"
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
            >
              <Star className={cn("h-5 w-5", value <= form.rating ? "fill-sun-500 text-sun-500" : "fill-transparent text-line")} />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 space-y-3">
        <Field label="Short title" htmlFor="review-title">
          <Input id="review-title" required minLength={2} maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Works well for my home" />
        </Field>
        <Field label="Your review" htmlFor="review-content">
          <Textarea id="review-content" required minLength={10} maxLength={2000} rows={3} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Tell other customers what you think." />
        </Field>
      </div>
      {error ? <p className="mt-2 text-[10px] text-red-600">{error}</p> : null}
      <div className="mt-3 flex justify-end">
        <Button type="submit" size="sm" loading={submit.isPending}>Send review</Button>
      </div>
    </form>
  );
}
