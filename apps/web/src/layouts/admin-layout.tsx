import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Calculator,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  FolderKanban,
  Gauge,
  LifeBuoy,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  UsersRound,
  Wrench,
} from "lucide-react";
import { DashboardShell, type NavGroup } from "@/components/dashboard/shell";

const groups: NavGroup[] = [
  {
    items: [
      { to: "/admin", label: "Overview", icon: Gauge, end: true },
      { to: "/admin/calculator", label: "Load calculator", icon: Calculator },
    ],
  },
  {
    label: "Sales",
    items: [
      { to: "/admin/enquiries", label: "Enquiries", icon: ClipboardList },
      { to: "/admin/quotations", label: "Quotations", icon: FileText },
      { to: "/admin/inspections", label: "Inspections", icon: CalendarCheck },
      { to: "/admin/customers", label: "Customers", icon: UsersRound },
    ],
  },
  {
    label: "Delivery",
    items: [{ to: "/admin/projects", label: "Projects", icon: FolderKanban }],
  },
  {
    label: "Finance",
    items: [
      { to: "/admin/payments", label: "Payments", icon: CreditCard },
      { to: "/admin/invoices", label: "Invoices", icon: ReceiptText },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { to: "/admin/inventory", label: "Inventory", icon: Boxes },
      { to: "/admin/support", label: "Support", icon: LifeBuoy },
      { to: "/admin/maintenance", label: "Maintenance", icon: Wrench },
      { to: "/admin/warranties", label: "Warranties", icon: ShieldCheck },
      { to: "/admin/reviews", label: "Reviews", icon: Star },
    ],
  },
  {
    label: "Business",
    items: [
      { to: "/admin/staff", label: "Team", icon: Building2 },
      { to: "/admin/reports", label: "Reports", icon: BarChart3 },
      { to: "/admin/settings", label: "Settings", icon: Settings },
      { to: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
];

export function AdminLayout() {
  return <DashboardShell base="/admin" label="Admin" groups={groups} />;
}
