import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Boxes, Check, MessageSquare, Package, Pencil, Plus, Search, ShieldCheck, Star, Wrench, X } from "lucide-react";
import { formatDate, formatDateTime, formatNaira } from "@solar/shared";
import { DashboardPageHeader, DataRow, SectionCard } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Pagination, ViewToggle, usePagination, useViewMode } from "@/components/ui/list-controls";
import { ImageDropUpload } from "@/components/upload/image-drop-upload";
import { apiGet, apiPatch, apiPost, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Product { id: string; sku: string; name: string; brand: string | null; category: string; description: string | null; imageUrl: string | null; price: number; costPrice: number | null; stockQuantity: number; lowStockThreshold: number; warrantyMonths: number | null; active: boolean; marketplace: boolean; supplier: { name: string } | null }
const categories = ["INVERTER", "BATTERY", "PANEL", "MOUNTING", "CABLE", "ACCESSORY", "SERVICE", "OTHER"];

const PRODUCT_PAGE_SIZE = 10;

export function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-products", "list");
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["admin-products", search, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(PRODUCT_PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      return apiGet<{ items: Product[]; total: number }>(`/admin/products?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE));
  return (
    <div>
      <DashboardPageHeader eyebrow="Operations" title="Products" description="Products used for quotations and the customer marketplace. Tick Show in marketplace so customers can buy a product." actions={<><ViewToggle mode={mode} onChange={setMode} /><Button size="sm" onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-3.5 w-3.5" /> Add product</Button></>} />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search product, product code or brand" className="h-9 pl-9 text-xs" /></div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? <EmptyState title="No products" description="Add inverters, batteries, panels and service lines to speed up quotations." actionLabel="Add product" onAction={() => setOpen(true)} icon={Package} /> : (
        <>
          {mode === "list" ? (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <div className="hidden min-w-[760px] grid-cols-[1.3fr_0.8fr_0.7fr_0.7fr_0.7fr_0.3fr] gap-3 border-b border-line bg-canvas px-5 py-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted md:grid"><span>Product</span><span>Category</span><span>Price</span><span>Stock</span><span>Warranty</span><span /></div>
              {query.data.items.map((product) => (
                <div key={product.id} className="grid min-w-[760px] gap-2 border-b border-line px-5 py-3 last:border-0 md:grid-cols-[1.3fr_0.8fr_0.7fr_0.7fr_0.7fr_0.3fr] md:items-center md:gap-3">
                  <div><p className="text-[10px] font-semibold">{product.name}</p><p className="mt-0.5 text-[8px] text-muted">{product.sku}{product.brand ? ` · ${product.brand}` : ""}{product.marketplace ? " · in marketplace" : ""}</p></div>
                  <p className="text-[9px] text-muted">{product.category.toLowerCase()}</p>
                  <p className="text-[10px] font-bold tabular">{formatNaira(product.price)}</p>
                  <p className={cn("text-[10px] font-semibold tabular", product.stockQuantity <= product.lowStockThreshold && "text-amber-700")}>{product.stockQuantity} units</p>
                  <p className="text-[9px] text-muted">{product.warrantyMonths ? `${product.warrantyMonths} mo` : "—"}</p>
                  <button type="button" onClick={() => { setEditing(product); setOpen(true); }} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted hover:text-brand-900" aria-label="Edit product"><Pencil className="h-3 w-3" /></button>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {query.data.items.map((product) => (
                <div key={product.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{product.category.toLowerCase()}{product.brand ? ` · ${product.brand}` : ""}</p><h2 className="mt-1 font-display text-base font-semibold tracking-tight">{product.name}</h2></div>
                    <button type="button" onClick={() => { setEditing(product); setOpen(true); }} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-muted hover:text-brand-900" aria-label="Edit product"><Pencil className="h-3 w-3" /></button>
                  </div>
                  <p className="mt-2 text-sm font-bold tabular">{formatNaira(product.price)}</p>
                  <p className={cn("mt-1 text-[10px] font-semibold", product.stockQuantity <= product.lowStockThreshold && "text-amber-700")}>{product.stockQuantity} units in stock</p>
                  <p className="mt-1 text-[9px] text-muted">{product.marketplace ? "Shown in customer marketplace" : "Not in marketplace"}</p>
                  {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="mt-2 h-16 w-16 rounded-lg border border-line object-cover" loading="lazy" /> : null}
                </div>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={PRODUCT_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
      <ProductModal product={editing} open={open} onOpenChange={setOpen} onDone={() => query.refetch()} />
    </div>
  );
}

function ProductModal({ product, open, onOpenChange, onDone }: { product: Product | null; open: boolean; onOpenChange: (open: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState({ sku: "", name: "", brand: "", category: "INVERTER", price: 0, costPrice: 0, stockQuantity: 0, lowStockThreshold: 3, warrantyMonths: 0, active: true, marketplace: true, description: "", imageUrl: "" });
  const [readyId, setReadyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  if (open && readyId !== (product?.id ?? "new")) {
    setReadyId(product?.id ?? "new");
    setForm(product ? { sku: product.sku, name: product.name, brand: product.brand ?? "", category: product.category, price: product.price, costPrice: product.costPrice ?? 0, stockQuantity: product.stockQuantity, lowStockThreshold: product.lowStockThreshold, warrantyMonths: product.warrantyMonths ?? 0, active: product.active, marketplace: product.marketplace, description: product.description ?? "", imageUrl: product.imageUrl ?? "" } : { sku: "", name: "", brand: "", category: "INVERTER", price: 0, costPrice: 0, stockQuantity: 0, lowStockThreshold: 3, warrantyMonths: 0, active: true, marketplace: true, description: "", imageUrl: "" });
  }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      const payload = { ...form, description: form.description || undefined, imageUrl: form.imageUrl || undefined, warrantyMonths: form.warrantyMonths || undefined, costPrice: form.costPrice || undefined };
      if (product) await apiPatch(`/admin/products/${product.id}`, payload);
      else await apiPost("/admin/products", payload);
      toast.success(product ? "Product updated." : "Product added."); onDone(); onOpenChange(false);
    } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={product ? "Edit product" : "Add a product"} description="Prices are used as default quotation lines and can still be edited per quote." size="lg">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Product name" htmlFor="product-name"><Input id="product-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
          <Field label="Product code" htmlFor="product-sku"><Input id="product-sku" required disabled={Boolean(product)} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} /></Field>
          <Field label="Category" htmlFor="product-category"><Select id="product-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}</Select></Field>
          <Field label="Brand" htmlFor="product-brand"><Input id="product-brand" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} /></Field>
          <Field label="Selling price (₦)" htmlFor="product-price"><Input id="product-price" type="number" min={0} required value={form.price || ""} onChange={(event) => setForm({ ...form, price: Number(event.target.value) })} /></Field>
          <Field label="Cost price (₦, internal)" htmlFor="product-cost"><Input id="product-cost" type="number" min={0} value={form.costPrice || ""} onChange={(event) => setForm({ ...form, costPrice: Number(event.target.value) })} /></Field>
          <Field label="Stock quantity" htmlFor="product-stock" hint={product ? "Use stock changes to update stock." : undefined}><Input id="product-stock" type="number" min={0} disabled={Boolean(product)} value={form.stockQuantity} onChange={(event) => setForm({ ...form, stockQuantity: Number(event.target.value) })} /></Field>
          <Field label="Low stock alert level" htmlFor="product-threshold"><Input id="product-threshold" type="number" min={0} value={form.lowStockThreshold} onChange={(event) => setForm({ ...form, lowStockThreshold: Number(event.target.value) })} /></Field>
          <Field label="Warranty months" htmlFor="product-warranty"><Input id="product-warranty" type="number" min={0} value={form.warrantyMonths} onChange={(event) => setForm({ ...form, warrantyMonths: Number(event.target.value) })} /></Field>
        </div>
        <ImageDropUpload value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} label="Product image (optional)" />
        <Field label="Short description (optional)" htmlFor="product-description"><Textarea id="product-description" rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Shown in the customer marketplace." /></Field>
        <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold"><input type="checkbox" checked={form.marketplace} onChange={(event) => setForm({ ...form, marketplace: event.target.checked })} className="h-4 w-4 accent-brand-700" /> Show this product in the customer marketplace</label>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>{product ? "Save changes" : "Add product"}</Button></div>
      </form>
    </Modal>
  );
}

interface InventoryData { products: Product[]; movements: Array<{ id: string; type: string; quantity: number; reason: string; createdAt: string; product: { name: string; sku: string }; createdBy: { firstName: string; lastName: string } | null }>; lowStock: Product[]; suppliers: Array<{ id: string; name: string; contact: string | null; phone: string | null; email: string | null }> }

export function AdminInventoryPage() {
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey: ["admin-inventory"], queryFn: () => apiGet<InventoryData>("/admin/inventory") });
  const productPager = usePagination(query.data?.products, 8);
  const movementPager = usePagination(query.data?.movements, 8);
  const supplierPager = usePagination(query.data?.suppliers, 8);
  return (
    <div>
      <DashboardPageHeader eyebrow="Operations" title="Inventory" description="Stock levels, low stock warnings and a full history of stock changes." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Stock change</Button>} />
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError || !query.data ? <ErrorState onRetry={() => query.refetch()} /> : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-white p-4"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Products</p><p className="mt-1 font-display text-2xl font-semibold">{query.data.products.length}</p></div>
            <div className={cn("rounded-xl border p-4", query.data.lowStock.length ? "border-amber-200 bg-amber-50" : "border-line bg-white")}><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Low stock</p><p className="mt-1 font-display text-2xl font-semibold">{query.data.lowStock.length}</p></div>
            <div className="rounded-xl border border-line bg-white p-4"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Stock changes</p><p className="mt-1 font-display text-2xl font-semibold">{query.data.movements.length}</p></div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <SectionCard title="Stock by product" noPadding>
              {productPager.pageItems.map((product) => <div key={product.id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0"><div><p className="text-[10px] font-semibold">{product.name}</p><p className="mt-0.5 text-[8px] text-muted">{product.sku}</p></div><span className={cn("text-[10px] font-bold tabular", product.stockQuantity <= product.lowStockThreshold ? "text-amber-700" : "text-ink")}>{product.stockQuantity}</span></div>)}
              <div className="px-5"><Pagination page={productPager.page} totalPages={productPager.totalPages} total={productPager.total} pageSize={productPager.pageSize} onPageChange={productPager.setPage} /></div>
            </SectionCard>
            <SectionCard title="Recent stock changes" noPadding>
              {query.data.movements.length ? <>{movementPager.pageItems.map((movement) => <div key={movement.id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0"><div><p className="text-[10px] font-semibold">{movement.product.name}</p><p className="mt-0.5 text-[8px] text-muted">{movement.reason} · {formatDate(movement.createdAt)}</p></div><span className={cn("text-[10px] font-bold tabular", movement.type === "OUT" ? "text-red-600" : "text-emerald-700")}>{movement.type === "OUT" ? "−" : "+"}{movement.quantity}</span></div>)}<div className="px-5"><Pagination page={movementPager.page} totalPages={movementPager.totalPages} total={movementPager.total} pageSize={movementPager.pageSize} onPageChange={movementPager.setPage} /></div></> : <p className="px-5 py-10 text-center text-[10px] text-muted">No stock changes yet.</p>}
            </SectionCard>
          </div>
          <SectionCard title="Suppliers" className="mt-4" noPadding>
            {query.data.suppliers.length ? <>{supplierPager.pageItems.map((supplier) => <div key={supplier.id} className="flex items-center justify-between border-b border-line px-5 py-3 text-[10px] last:border-0"><div><p className="font-semibold">{supplier.name}</p><p className="mt-0.5 text-[8px] text-muted">{supplier.contact ?? "No contact"} · {supplier.phone ?? "No phone"}</p></div><span className="text-[9px] text-muted">{supplier.email}</span></div>)}<div className="px-5"><Pagination page={supplierPager.page} totalPages={supplierPager.totalPages} total={supplierPager.total} pageSize={supplierPager.pageSize} onPageChange={supplierPager.setPage} /></div></> : <p className="px-5 py-8 text-center text-[10px] text-muted">No suppliers yet.</p>}
          </SectionCard>
        </>
      )}
      <StockMovementModal open={open} onOpenChange={setOpen} products={query.data?.products ?? []} onDone={() => query.refetch()} />
    </div>
  );
}

function StockMovementModal({ open, onOpenChange, products, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; products: Product[]; onDone: () => void }) {
  const [form, setForm] = useState({ productId: "", type: "IN", quantity: 1, reason: "", reference: "" });
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPost("/admin/inventory/movements", form); toast.success("Stock change saved."); onDone(); onOpenChange(false); setForm({ productId: "", type: "IN", quantity: 1, reason: "", reference: "" }); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Record a stock change" description="Every stock change is saved in the history." size="md">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Product" htmlFor="movement-product"><Select id="movement-product" required value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}><option value="">Select product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stockQuantity} in stock</option>)}</Select></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Type" htmlFor="movement-type"><Select id="movement-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="IN">Stock in</option><option value="OUT">Stock out</option><option value="ADJUSTMENT">Adjustment</option></Select></Field><Field label="Quantity" htmlFor="movement-qty"><Input id="movement-qty" type="number" min={1} required value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} /></Field></div>
        <Field label="Reason" htmlFor="movement-reason"><Input id="movement-reason" required value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="Purchase, project use, stock count…" /></Field>
        <Field label="Reference (optional)" htmlFor="movement-reference"><Input id="movement-reference" value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Save change</Button></div>
      </form>
    </Modal>
  );
}

interface Ticket { id: string; reference: string; subject: string; category: string; status: string; priority: string; createdAt: string; customer: { id: string; firstName: string; lastName: string; email: string; phone: string }; _count: { messages: number } }
interface TicketDetail extends Ticket { description: string; messages: Array<{ id: string; body: string; createdAt: string; author: { firstName: string; lastName: string; role: string } }> }

const SUPPORT_PAGE_SIZE = 10;

export function AdminSupportPage() {
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-support", "list");
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["admin-tickets", status, search, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(SUPPORT_PAGE_SIZE), page: String(page) });
      if (status !== "ALL") params.set("status", status);
      if (search) params.set("search", search);
      return apiGet<{ items: Ticket[]; total: number }>(`/admin/tickets?${params.toString()}`);
    },
  });
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / SUPPORT_PAGE_SIZE));
  return (
    <div>
      <DashboardPageHeader eyebrow="Operations" title="Support" description="Fault reports and customer questions from the portal." actions={<><ViewToggle mode={mode} onChange={setMode} /><Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 text-xs">{["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item.replaceAll("_", " ")}</option>)}</Select></>} />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search ticket or customer" className="h-9 pl-9 text-xs" /></div>
      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.items.length ? <EmptyState title="No support tickets" description="Customer support requests will appear here." icon={MessageSquare} /> : (
        <>
          {mode === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              {query.data.items.map((ticket) => <button key={ticket.id} type="button" onClick={() => setSelected(ticket.id)} className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5 text-left last:border-0 hover:bg-canvas"><div><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{ticket.reference} · {ticket.category.replaceAll("_", " ")}</p><p className="mt-1 text-[11px] font-semibold">{ticket.subject}</p><p className="mt-0.5 text-[9px] text-muted">{ticket.customer.firstName} {ticket.customer.lastName} · {formatDate(ticket.createdAt)} · {ticket._count.messages} messages</p></div><div className="flex items-center gap-2"><StatusBadge status={ticket.priority} /><StatusBadge status={ticket.status} /><ArrowRight className="h-3.5 w-3.5 text-muted/40" /></div></button>)}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {query.data.items.map((ticket) => <button key={ticket.id} type="button" onClick={() => setSelected(ticket.id)} className="rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand-900/25"><div className="flex items-start justify-between gap-2"><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{ticket.reference}</p><StatusBadge status={ticket.status} /></div><p className="mt-2 text-[11px] font-semibold">{ticket.subject}</p><p className="mt-1 text-[9px] text-muted">{ticket.customer.firstName} {ticket.customer.lastName}</p><p className="mt-1 text-[9px] text-muted">{formatDate(ticket.createdAt)} · {ticket._count.messages} messages</p></button>)}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={SUPPORT_PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
      <AdminTicketModal ticketId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function AdminTicketModal({ ticketId, onClose }: { ticketId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState(""); const [sending, setSending] = useState(false);
  const query = useQuery({ queryKey: ["admin-ticket", ticketId], queryFn: () => apiGet<TicketDetail>(`/admin/tickets/${ticketId}`), enabled: Boolean(ticketId) });
  const update = useMutation({
    mutationFn: (payload: Record<string, unknown>) => apiPatch(`/admin/tickets/${ticketId}`, payload),
    onSuccess: () => { toast.success("Ticket updated."); queryClient.invalidateQueries({ queryKey: ["admin-ticket", ticketId] }); queryClient.invalidateQueries({ queryKey: ["admin-tickets"] }); },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });
  const send = async () => {
    if (!reply.trim()) return; setSending(true);
    try { await apiPost(`/admin/tickets/${ticketId}/messages`, { body: reply }); setReply(""); await query.refetch(); queryClient.invalidateQueries({ queryKey: ["admin-tickets"] }); } catch (error) { toast.error(apiErrorMessage(error)); } finally { setSending(false); }
  };
  return (
    <Modal open={Boolean(ticketId)} onOpenChange={(value) => { if (!value) onClose(); }} title={query.data?.subject ?? "Ticket"} description={query.data ? `${query.data.reference} · ${query.data.customer.firstName} ${query.data.customer.lastName}` : "Loading…"} size="xl">
      {query.isLoading ? <Skeleton className="h-48" /> : query.isError || !query.data ? <ErrorState onRetry={() => query.refetch()} /> : (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <div className="mb-4 flex flex-wrap gap-2"><StatusBadge status={query.data.status} /><StatusBadge status={query.data.priority} /></div>
            <div className="space-y-2">
              {query.data.messages.map((message) => <div key={message.id} className="rounded-xl border border-line bg-canvas p-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-bold">{message.author.firstName} {message.author.lastName} · {message.author.role.toLowerCase()}</p><span className="text-[8px] text-muted">{formatDateTime(message.createdAt)}</span></div><p className="mt-1.5 whitespace-pre-line text-[11px] leading-6 text-ink/75">{message.body}</p></div>)}
            </div>
            <div className="mt-4 border-t border-line pt-3"><Textarea rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Reply to the customer…" /><div className="mt-2 flex justify-end"><Button size="sm" loading={sending} onClick={() => void send()} disabled={!reply.trim()}>Send reply</Button></div></div>
          </div>
          <div className="space-y-4">
            <SectionCard title="Ticket controls">
              <Field label="Status" htmlFor="ticket-status"><Select id="ticket-status" value={query.data.status} onChange={(event) => update.mutate({ status: event.target.value })}>{["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</Select></Field>
              <Field label="Priority" htmlFor="ticket-priority"><Select id="ticket-priority" value={query.data.priority} onChange={(event) => update.mutate({ priority: event.target.value })}>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((item) => <option key={item}>{item}</option>)}</Select></Field>
            </SectionCard>
            <SectionCard title="Customer"><DataRow label="Name" value={`${query.data.customer.firstName} ${query.data.customer.lastName}`} /><DataRow label="Phone" value={query.data.customer.phone} /><DataRow label="Email" value={query.data.customer.email} /></SectionCard>
          </div>
        </div>
      )}
    </Modal>
  );
}

interface Maintenance { id: string; reference: string; type: string; description: string; status: string; preferredDate: string | null; createdAt: string; customer: { firstName: string; lastName: string; phone: string }; project: { title: string } | null }

export function AdminMaintenancePage() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useViewMode("admin-maintenance", "list");
  const query = useQuery({ queryKey: ["admin-maintenance"], queryFn: () => apiGet<Maintenance[]>("/admin/maintenance") });
  const pager = usePagination(query.data, 8);
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch(`/admin/maintenance/${id}`, { status }),
    onSuccess: () => { toast.success("Maintenance updated."); queryClient.invalidateQueries({ queryKey: ["admin-maintenance"] }); },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });
  return (
    <div>
      <DashboardPageHeader eyebrow="Operations" title="Maintenance" description="Service requests from customers. Confirm scheduling and update the status." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? <EmptyState title="No maintenance requests" description="Customer service requests will appear here." icon={Wrench} /> : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "space-y-3"}>{pager.pageItems.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4"><div className="max-w-xl"><p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{request.reference} · {request.type}</p><p className="mt-1 text-[11px] font-semibold">{request.customer.firstName} {request.customer.lastName} · {request.customer.phone}</p><p className="mt-1 text-[10px] leading-5 text-muted">{request.description}</p><p className="mt-1 text-[9px] text-muted">Requested {formatDate(request.createdAt)}{request.preferredDate ? ` · Preferred ${formatDate(request.preferredDate)}` : ""}</p></div><Select value={request.status} onChange={(event) => update.mutate({ id: request.id, status: event.target.value })} className="h-8 w-36 text-[10px]">{["REQUESTED", "SCHEDULED", "COMPLETED", "CANCELLED"].map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}</Select></div>)}</div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}

interface Warranty { id: string; equipmentName: string; manufacturer: string; model: string | null; serialNumber: string | null; installedAt: string; expiresAt: string; customer: { firstName: string; lastName: string }; project: { reference: string } | null }

export function AdminWarrantiesPage() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useViewMode("admin-warranties", "list");
  const query = useQuery({ queryKey: ["admin-warranties"], queryFn: () => apiGet<Warranty[]>("/admin/warranties") });
  const pager = usePagination(query.data, 8);
  return (
    <div>
      <DashboardPageHeader eyebrow="Operations" title="Warranties" description="Manufacturer warranty records linked to the customer and equipment serial number." actions={<><ViewToggle mode={mode} onChange={setMode} /><Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Add warranty</Button></>} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? <EmptyState title="No warranty records" description="Add warranty terms when equipment is handed over." actionLabel="Add warranty" onAction={() => setOpen(true)} icon={ShieldCheck} /> : (
        <>
        <div className={mode === "grid" ? "grid gap-3 lg:grid-cols-2" : "overflow-hidden rounded-2xl border border-line bg-white"}>{pager.pageItems.map((warranty) => { const expired = new Date(warranty.expiresAt) < new Date(); return <div key={warranty.id} className={cn("flex flex-wrap items-center justify-between gap-3", mode === "grid" ? "rounded-2xl border border-line bg-white p-4" : "border-b border-line px-5 py-3.5 last:border-0")}><div><p className="text-[10px] font-semibold">{warranty.equipmentName}</p><p className="mt-0.5 text-[8px] text-muted">{warranty.customer.firstName} {warranty.customer.lastName} · {warranty.manufacturer} · {warranty.serialNumber ?? "no serial"}</p></div><p className="text-[9px] text-muted">Expires {formatDate(warranty.expiresAt)}</p><span className={cn("rounded-full border px-2 py-1 text-[8px] font-bold uppercase", expired ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700")}>{expired ? "Expired" : "Active"}</span></div>; })}</div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
      <WarrantyModal open={open} onOpenChange={setOpen} onDone={() => query.refetch()} />
    </div>
  );
}

function WarrantyModal({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; onDone: () => void }) {
  const [form, setForm] = useState({ customerId: "", equipmentName: "", manufacturer: "", model: "", serialNumber: "", installedAt: new Date().toISOString().split("T")[0]!, warrantyMonths: 12, terms: "" });
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const customers = useQuery({ queryKey: ["admin-customers", "warranty"], queryFn: () => apiGet<{ items: CustomerOption[] }>("/admin/customers?limit=100"), enabled: open });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try { await apiPost("/admin/warranties", { ...form, installedAt: new Date(`${form.installedAt}T12:00:00`).toISOString() }); toast.success("Warranty recorded."); onDone(); onOpenChange(false); } catch (err) { setError(apiErrorMessage(err)); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Register a warranty" description="Use the maker's real terms. Do not promise cover the maker does not give." size="lg">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Customer" htmlFor="warranty-customer"><Select id="warranty-customer" required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">Select customer</option>{customers.data?.items.map((customer) => <option key={customer.id} value={customer.id}>{customer.firstName} {customer.lastName} · {customer.email}</option>)}</Select></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Equipment" htmlFor="warranty-equipment"><Input id="warranty-equipment" required value={form.equipmentName} onChange={(event) => setForm({ ...form, equipmentName: event.target.value })} /></Field>
          <Field label="Manufacturer" htmlFor="warranty-manufacturer"><Input id="warranty-manufacturer" required value={form.manufacturer} onChange={(event) => setForm({ ...form, manufacturer: event.target.value })} /></Field>
          <Field label="Model" htmlFor="warranty-model"><Input id="warranty-model" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} /></Field>
          <Field label="Serial number" htmlFor="warranty-serial"><Input id="warranty-serial" value={form.serialNumber} onChange={(event) => setForm({ ...form, serialNumber: event.target.value })} /></Field>
          <Field label="Installation date" htmlFor="warranty-installed"><Input id="warranty-installed" type="date" required value={form.installedAt} onChange={(event) => setForm({ ...form, installedAt: event.target.value })} /></Field>
          <Field label="Warranty months" htmlFor="warranty-months"><Input id="warranty-months" type="number" min={1} required value={form.warrantyMonths} onChange={(event) => setForm({ ...form, warrantyMonths: Number(event.target.value) })} /></Field>
        </div>
        <Field label="Manufacturer terms" htmlFor="warranty-terms"><Textarea id="warranty-terms" rows={4} required minLength={10} value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} placeholder="Copy the actual cover terms or a link to the manufacturer document." /></Field>
        {error ? <p className="text-[10px] text-red-600">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={saving}>Save warranty</Button></div>
      </form>
    </Modal>
  );
}

interface CustomerOption { id: string; firstName: string; lastName: string; email: string }
interface Review { id: string; name: string; rating: number; title: string; content: string; status: string; createdAt: string; customer: { email: string } | null; project: { title: string } | null; product: { name: string } | null }

export function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useViewMode("admin-reviews", "grid");
  const query = useQuery({ queryKey: ["admin-reviews"], queryFn: () => apiGet<Review[]>("/admin/reviews") });
  const pager = usePagination(query.data, 6);
  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch(`/admin/reviews/${id}`, { status }),
    onSuccess: () => { toast.success("Review updated."); queryClient.invalidateQueries({ queryKey: ["admin-reviews"] }); },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });
  return (
    <div>
      <DashboardPageHeader eyebrow="Relationships" title="Reviews" description="Check customer reviews. Only approved reviews appear on the public website." actions={<ViewToggle mode={mode} onChange={setMode} />} />
      {query.isLoading ? <Skeleton className="h-72" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !query.data?.length ? <EmptyState title="No reviews" description="Customers can submit reviews from their portal after a project." icon={Star} /> : (
        <>
        <div className={mode === "grid" ? "grid gap-3 md:grid-cols-2" : "space-y-3"}>{pager.pageItems.map((review) => <div key={review.id} className="rounded-2xl border border-line bg-white p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold">{review.name}</p><p className="mt-0.5 text-[9px] text-muted">{review.customer?.email ?? "No account"} · {formatDate(review.createdAt)}{review.product ? ` · Product: ${review.product.name}` : ""}</p></div><StatusBadge status={review.status} /></div><p className="mt-3 text-[10px] font-bold text-sun-600">{"★".repeat(review.rating)}</p><p className="mt-2 text-[11px] font-semibold">{review.title}</p><p className="mt-1 text-[10px] leading-5 text-muted">{review.content}</p><div className="mt-3 flex gap-2 border-t border-line pt-3"><Button size="sm" variant="secondary" onClick={() => moderate.mutate({ id: review.id, status: "APPROVED" })}><Check className="h-3 w-3" /> Approve</Button><Button size="sm" variant="ghost" onClick={() => moderate.mutate({ id: review.id, status: "REJECTED" })}><X className="h-3 w-3" /> Reject</Button></div></div>)}</div>
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} pageSize={pager.pageSize} onPageChange={pager.setPage} />
        </>
      )}
    </div>
  );
}
