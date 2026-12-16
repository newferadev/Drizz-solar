import {
  Bell,
  Calculator,
  CreditCard,
  FileText,
  FolderKanban,
  Gauge,
  LifeBuoy,
  MessageSquare,
  ReceiptText,
  ShieldCheck,
  Star,
  Store,
  Wrench,
} from "lucide-react";
import { DashboardShell, type NavGroup } from "@/components/dashboard/shell";

const groups: NavGroup[] = [
  {
    items: [
      { to: "/portal", label: "Overview", icon: Gauge, end: true },
      { to: "/portal/calculator", label: "Load calculator", icon: Calculator },
      { to: "/portal/enquiries", label: "My enquiries", icon: MessageSquare },
      { to: "/portal/quotations", label: "Quotations", icon: FileText },
      { to: "/portal/projects", label: "Installations", icon: FolderKanban },
    ],
  },
  {
    label: "Money",
    items: [
      { to: "/portal/payments", label: "Payments", icon: CreditCard },
      { to: "/portal/invoices", label: "Invoices", icon: ReceiptText },
    ],
  },
  {
    label: "Shop",
    items: [{ to: "/portal/marketplace", label: "Marketplace", icon: Store }],
  },
  {
    label: "Aftercare",
    items: [
      { to: "/portal/support", label: "Support tickets", icon: LifeBuoy },
      { to: "/portal/maintenance", label: "Maintenance", icon: Wrench },
      { to: "/portal/warranties", label: "Warranties", icon: ShieldCheck },
      { to: "/portal/reviews", label: "Reviews", icon: Star },
      { to: "/portal/notifications", label: "Notifications", icon: Bell },
    ],
  },
];

export function PortalLayout() {
  return <DashboardShell base="/portal" label="Customer" groups={groups} />;
}
