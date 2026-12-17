import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, Search, ShoppingBag } from "lucide-react";
import { formatDate, formatNaira } from "@solar/shared";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/field";
import { Pagination, ViewToggle, useViewMode } from "@/components/ui/list-controls";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { apiErrorMessage, apiGet, apiPatch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Order {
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
  paymentReference: string | null;
  invoice: { id: string; number: string; status: string } | null;
  customer: { id: string; firstName: string; lastName: string; email: string; phone: string };
  items: OrderItem[];
}

const statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAGE_SIZE = 10;

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [mode, setMode] = useViewMode("admin-orders", "list");

  const query = useQuery({
    queryKey: ["admin-orders", search, status, page],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
      if (search) params.set("search", search);
      if (status !== "ALL") params.set("status", status);
      return apiGet<{ items: Order[]; total: number }>(`/admin/orders?${params.toString()}`);
    },
  });

  const update = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) => apiPatch(`/admin/orders/${id}`, { status: value }),
    onSuccess: () => {
      toast.success("Order updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Operations"
        title="Orders"
        description="Orders customers sent from the marketplace. Confirm each order, then update it as it moves to delivery."
        actions={<ViewToggle mode={mode} onChange={setMode} />}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search order, customer or email"
            className="h-9 pl-9 text-xs"
          />
        </div>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-9 text-xs sm:w-44"
        >
          {["ALL", ...statuses].map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item.toLowerCase()}</option>)}
        </Select>
      </div>

      {query.isLoading ? <Skeleton className="h-80" /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : !items.length ? (
        <EmptyState title="No orders yet" description="When a customer sends an order from the marketplace, it will appear here." icon={ShoppingBag} />
      ) : (
        <>
          {mode === "list" ? (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <div className="hidden min-w-[860px] grid-cols-[1fr_1.1fr_1fr_0.8fr_0.9fr] gap-3 border-b border-line bg-canvas px-5 py-3 text-[8px] font-bold uppercase tracking-[0.14em] text-muted md:grid">
                <span>Order</span><span>Customer</span><span>Items</span><span>Total</span><span>Status</span>
              </div>
              {items.map((order) => (
                <div key={order.id} className="grid min-w-[860px] gap-2 border-b border-line px-5 py-4 last:border-0 md:grid-cols-[1fr_1.1fr_1fr_0.8fr_0.9fr] md:items-center md:gap-3">
                  <div>
                    <p className="text-[10px] font-bold">{order.reference}</p>
                    <p className="mt-0.5 text-[8px] text-muted">{formatDate(order.createdAt)}</p>
                    <span className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider", order.paidAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{order.paidAt ? "Paid" : "Unpaid"}</span>
                    {order.invoice ? <p className="mt-0.5 text-[8px] text-muted">Invoice {order.invoice.number}</p> : null}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold">{order.customerName}</p>
                    <p className="mt-0.5 text-[8px] text-muted">{order.phone} · {order.customer.email}</p>
                  </div>
                  <div>
                    {order.items.map((item) => <p key={item.id} className="text-[9px] text-muted">{item.quantity} × {item.name}</p>)}
                    <p className="mt-0.5 text-[8px] text-muted">{order.address}, {order.city}, {order.state}</p>
                  </div>
                  <p className="text-[11px] font-bold tabular">{formatNaira(order.total)}</p>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={order.status} />
                    <Select
                      value={order.status}
                      onChange={(event) => update.mutate({ id: order.id, value: event.target.value })}
                      className="h-8 w-32 text-[10px]"
                      aria-label={`Change status for ${order.reference}`}
                    >
                      {statuses.map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((order) => (
                <div key={order.id} className={cn("rounded-2xl border border-line bg-white p-5")}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-brand-600">{order.reference}</p>
                      <h2 className="mt-1 font-display text-base font-semibold tracking-tight">{order.customerName}</h2>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted"><Phone className="h-3 w-3" /> {order.phone}</p>
                  <p className="mt-1 text-[10px] leading-5 text-muted">{order.address}, {order.city}, {order.state}</p>
                  <div className="mt-3 space-y-1 border-t border-line pt-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-[10px]">
                        <span className="text-muted">{item.quantity} × {item.name}</span>
                        <span className="font-semibold tabular">{formatNaira(item.total)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                    <span className="text-xs font-bold tabular">{formatNaira(order.total)}</span>
                    <Select
                      value={order.status}
                      onChange={(event) => update.mutate({ id: order.id, value: event.target.value })}
                      className="h-8 w-32 text-[10px]"
                      aria-label={`Change status for ${order.reference}`}
                    >
                      {statuses.map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}
                    </Select>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-[8px] text-muted">
                    {formatDate(order.createdAt)}
                    <span className={cn("rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider", order.paidAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
                      {order.paidAt ? "Paid" : "Unpaid"}
                    </span>
                    {order.invoice ? <span>Invoice {order.invoice.number}</span> : null}
                  </p>
                </div>
              ))}
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
