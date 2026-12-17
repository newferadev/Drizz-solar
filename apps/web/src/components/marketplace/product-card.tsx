import { Link } from "react-router-dom";
import { ArrowRight, Flame, Minus, Plus, ShoppingBag, ShoppingCart, Sparkles, Star } from "lucide-react";
import { formatNaira } from "@solar/shared";
import { cn } from "@/lib/utils";

export interface MarketProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  warrantyMonths: number | null;
  imageUrl: string | null;
  createdAt?: string;
  unitsSold?: number;
  rating?: number | null;
  ratingCount?: number;
}

const CATEGORY_STYLE: Record<string, { chip: string; glow: string; icon: string }> = {
  INVERTER: { chip: "bg-brand-700 text-white", glow: "from-brand-100 via-white to-brand-50", icon: "⚡" },
  BATTERY: { chip: "bg-emerald-700 text-white", glow: "from-emerald-100 via-white to-teal-50", icon: "🔋" },
  PANEL: { chip: "bg-sun-500 text-brand-950", glow: "from-amber-100 via-white to-orange-50", icon: "☀️" },
  MOUNTING: { chip: "bg-slate-700 text-white", glow: "from-slate-200 via-white to-slate-50", icon: "🔩" },
  CABLE: { chip: "bg-orange-600 text-white", glow: "from-orange-100 via-white to-amber-50", icon: "🔌" },
  ACCESSORY: { chip: "bg-sky-700 text-white", glow: "from-sky-100 via-white to-cyan-50", icon: "🛠️" },
  SERVICE: { chip: "bg-violet-700 text-white", glow: "from-violet-100 via-white to-indigo-50", icon: "🧰" },
  OTHER: { chip: "bg-brand-900 text-white", glow: "from-brand-100 via-white to-canvas", icon: "📦" },
};

export function isNewProduct(product: MarketProduct) {
  if (!product.createdAt) return false;
  return Date.now() - new Date(product.createdAt).getTime() < 30 * 24 * 60 * 60 * 1000;
}

export function productLabel(product: MarketProduct) {
  return product.brand ? `${product.brand}` : product.category.toLowerCase();
}

export function Stars({ rating, size = "sm" }: { rating: number | null | undefined; size?: "sm" | "md" }) {
  const value = rating ?? 0;
  const dim = size === "md" ? "h-4 w-4" : "h-3 w-3";
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          className={cn(dim, index <= Math.round(value) ? "fill-sun-500 text-sun-500" : "fill-transparent text-line")}
          strokeWidth={2}
        />
      ))}
    </span>
  );
}

export function StockPill({ stockQuantity, className }: { stockQuantity: number; className?: string }) {
  const soldOut = stockQuantity <= 0;
  const low = stockQuantity > 0 && stockQuantity <= 5;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[8px] font-bold",
        soldOut
          ? "border-line bg-canvas text-muted"
          : low
            ? "border-orange-200 bg-orange-50 text-orange-700"
            : "border-emerald-200 bg-emerald-50 text-emerald-700",
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          soldOut ? "bg-muted/50" : low ? "animate-pulse bg-orange-500" : "bg-emerald-500",
        )}
      />
      {soldOut ? "Out of stock" : low ? `Only ${stockQuantity} left` : `${stockQuantity} in stock`}
    </span>
  );
}

export function Badges({ product, bestSeller }: { product: MarketProduct; bestSeller?: boolean }) {
  const soldOut = product.stockQuantity <= 0;
  const fresh = isNewProduct(product);
  return (
    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-start justify-between gap-2">
      <div className="flex flex-wrap gap-1">
        {soldOut ? (
          <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white backdrop-blur">
            Sold out
          </span>
        ) : bestSeller ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-600 to-sun-500 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white shadow-sm">
            <Flame className="h-2.5 w-2.5" /> Best seller
          </span>
        ) : null}
        {!soldOut && fresh ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-900/90 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white backdrop-blur">
            <Sparkles className="h-2.5 w-2.5" /> New
          </span>
        ) : null}
        {!soldOut && (product.unitsSold ?? 0) >= 5 ? (
          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-800 shadow-sm backdrop-blur">
            {product.unitsSold} sold
          </span>
        ) : null}
      </div>
    </div>
  );
}

function RatingLine({ product }: { product: MarketProduct }) {
  const count = product.ratingCount ?? 0;
  if (!count || product.rating === null || product.rating === undefined) {
    return <p className="text-[9px] text-muted">No reviews yet</p>;
  }
  return (
    <p className="flex items-center gap-1 text-[9px] text-muted">
      <Stars rating={product.rating} />
      <span className="font-bold text-ink">{product.rating.toFixed(1)}</span>
      <span>({count})</span>
    </p>
  );
}

export function CartControls({
  product,
  quantity,
  onAdd,
  onSetQuantity,
  className,
}: {
  product: MarketProduct;
  quantity: number;
  onAdd: () => void;
  onSetQuantity: (quantity: number) => void;
  className?: string;
}) {
  const soldOut = product.stockQuantity <= 0;
  if (quantity > 0) {
    return (
      <div className={cn("inline-flex items-center gap-0.5 rounded-full border border-brand-700/20 bg-brand-50 p-0.5", className)}>
        <button type="button" onClick={() => onSetQuantity(quantity - 1)} className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand-800 shadow-sm hover:bg-brand-100" aria-label={`Remove one ${product.name}`}><Minus className="h-3 w-3" /></button>
        <span className="min-w-5 text-center text-[10px] font-bold tabular text-brand-900">{quantity}</span>
        <button type="button" onClick={onAdd} disabled={quantity >= product.stockQuantity} className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand-800 shadow-sm hover:bg-brand-100 disabled:opacity-40" aria-label={`Add one ${product.name}`}><Plus className="h-3 w-3" /></button>
      </div>
    );
  }
  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={onAdd}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-brand-900 px-3 text-[10px] font-bold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted",
        className,
      )}
    >
      <ShoppingCart className="h-3.5 w-3.5" /> {soldOut ? "Out of stock" : "Add to cart"}
    </button>
  );
}

/**
 * One marketplace product card. The image sits in a soft frame and is never cropped.
 * The card shows only the name, label, rating, price and stock. "Read more" opens the detail page.
 */
export function MarketplaceProductCard({
  product,
  mode = "grid",
  bestSeller,
  quantity,
  onAdd,
  onSetQuantity,
}: {
  product: MarketProduct;
  mode?: "grid" | "list";
  bestSeller?: boolean;
  quantity: number;
  onAdd: () => void;
  onSetQuantity: (quantity: number) => void;
}) {
  const style = CATEGORY_STYLE[product.category] ?? CATEGORY_STYLE.OTHER!;
  const label = productLabel(product);
  const grid = mode === "grid";

  return (
    <article
      className={cn(
        "group relative flex overflow-hidden rounded-[1.3rem] border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:border-brand-700/25 hover:shadow-[0_20px_45px_-28px_rgba(10,124,110,0.55)]",
        grid ? "flex-col" : "flex-col sm:flex-row sm:items-stretch",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-gradient-to-br",
          style.glow,
          grid ? "aspect-[16/10] w-full" : "aspect-[16/10] w-full sm:aspect-auto sm:w-44",
        )}
      >
        <Badges product={product} bestSeller={bestSeller} />
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain p-3 transition duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-700/70">
            <span className="text-2xl" aria-hidden>{style.icon}</span>
            <ShoppingBag className="h-5 w-5" />
          </div>
        )}
        {grid ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white/70 to-transparent" />
        ) : null}
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col", grid ? "p-3" : "p-3 sm:p-4")}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn("rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em]", style.chip)}>
            {product.category.toLowerCase()}
          </span>
          {product.brand ? <span className="truncate text-[9px] font-semibold uppercase tracking-wider text-muted">{label}</span> : null}
        </div>

        <h2 className="mt-1.5 font-display text-sm font-semibold leading-snug tracking-tight text-ink">
          <Link to={`/portal/marketplace/${product.id}`} className="line-clamp-2 transition hover:text-brand-700">
            {product.name}
          </Link>
        </h2>

        <div className="mt-1">
          <RatingLine product={product} />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-bold tracking-tight text-brand-900 tabular">{formatNaira(product.price)}</p>
          <StockPill stockQuantity={product.stockQuantity} />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line pt-2.5">
          <CartControls product={product} quantity={quantity} onAdd={onAdd} onSetQuantity={onSetQuantity} />
          <Link
            to={`/portal/marketplace/${product.id}`}
            className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-700 transition hover:gap-2 hover:text-brand-900"
          >
            Read more <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
