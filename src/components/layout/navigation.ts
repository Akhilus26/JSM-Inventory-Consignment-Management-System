import {
  ArrowLeftRight,
  Banknote,
  BarChart3,
  Boxes,
  Building2,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  Package,
  PackageX,
  Receipt,
  RefreshCw,
  ScrollText,
  Settings,
  ShieldCheck,
  SquareCheckBig,
  Stethoscope,
  Truck,
  Undo2,
  Users,
  Warehouse,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Permission required to see this item: "module:action". */
  permission?: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    label: "Dashboard",
    items: [
      {
        label: "Dashboard Overview",
        to: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard:view",
      },
    ],
  },
  {
    label: "Master Management",
    items: [
      { label: "Users", to: "/users", icon: Users, permission: "users:view" },
      { label: "Roles & Permissions", to: "/roles", icon: ShieldCheck, permission: "roles:view" },
      { label: "Suppliers", to: "/suppliers", icon: Truck, permission: "suppliers:view" },
      { label: "Products", to: "/products", icon: Package, permission: "products:view" },
      { label: "Batches", to: "/batches", icon: Layers, permission: "products:view" },
      { label: "Hospitals", to: "/hospitals", icon: Building2, permission: "hospitals:view" },
      { label: "Doctors", to: "/doctors", icon: Stethoscope, permission: "hospitals:view" },
      { label: "Godowns / Locations", to: "/godowns", icon: Warehouse, permission: "godowns:view" },
    ],
  },
  {
    label: "Inventory Management",
    items: [
      {
        label: "Stock Overview",
        to: "/inventory/stock",
        icon: Boxes,
        permission: "inventory:view",
      },
      {
        label: "Stock Receipts",
        to: "/inventory/receipts",
        icon: ClipboardList,
        permission: "inventory:view",
      },
      {
        label: "Stock Transfers",
        to: "/inventory/transfers",
        icon: ArrowLeftRight,
        permission: "inventory:view",
      },
      {
        label: "Barcode Scanning",
        to: "/inventory/barcode",
        icon: ScanIcon,
        permission: "inventory:view",
      },
      {
        label: "Damaged Stock",
        to: "/inventory/damaged",
        icon: PackageX,
        permission: "inventory:view",
      },
      {
        label: "Expired Stock",
        to: "/inventory/expired",
        icon: CalendarX,
        permission: "inventory:view",
      },
      {
        label: "Stock Movement History",
        to: "/inventory/movements",
        icon: History,
        permission: "inventory:view",
      },
    ],
  },
  {
    label: "Hospital Transactions",
    items: [
      {
        label: "Requisitions",
        to: "/hospitals/requisitions",
        icon: FileText,
        permission: "hospital-transactions:view",
      },
      {
        label: "Deliveries / Challans",
        to: "/hospitals/deliveries",
        icon: Truck,
        permission: "hospital-transactions:view",
      },
      {
        label: "Item Returns",
        to: "/hospitals/returns",
        icon: Undo2,
        permission: "hospital-transactions:view",
      },
      {
        label: "Usage Confirmation",
        to: "/hospitals/usage",
        icon: SquareCheckBig,
        permission: "hospital-transactions:view",
      },
      {
        label: "Billing Records",
        to: "/hospitals/billing",
        icon: Receipt,
        permission: "hospital-transactions:view",
      },
    ],
  },
  {
    label: "Operations & Approvals",
    items: [
      { label: "Approvals", to: "/approvals", icon: ShieldCheck, permission: "approvals:view" },
      {
        label: "Cash Collection",
        to: "/cash-collection",
        icon: Banknote,
        permission: "cash-collection:view",
      },
    ],
  },
  {
    label: "TallyPrime Integration",
    items: [
      { label: "Sync Dashboard", to: "/tally", icon: RefreshCw, permission: "tally:view" },
      { label: "Pending Sync", to: "/tally/pending", icon: Clock, permission: "tally:view" },
      {
        label: "Successful Sync",
        to: "/tally/successful",
        icon: CheckCircle2,
        permission: "tally:view",
      },
      { label: "Failed Sync", to: "/tally/failed", icon: XCircle, permission: "tally:view" },
      { label: "Sync History", to: "/tally/history", icon: ListChecks, permission: "tally:view" },
    ],
  },
  {
    label: "Reports",
    items: [
      { label: "Stock Reports", to: "/reports/stock", icon: BarChart3, permission: "reports:view" },
      {
        label: "Batch & Expiry Reports",
        to: "/reports/batches",
        icon: CalendarClock,
        permission: "reports:view",
      },
      {
        label: "Delivery Reports",
        to: "/reports/deliveries",
        icon: Truck,
        permission: "reports:view",
      },
      { label: "Returns Reports", to: "/reports/returns", icon: Undo2, permission: "reports:view" },
      {
        label: "Movement Reports",
        to: "/reports/movements",
        icon: History,
        permission: "reports:view",
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Audit Logs",
        to: "/system/audit-logs",
        icon: ScrollText,
        permission: "system:view",
      },
      { label: "Settings", to: "/system/settings", icon: Settings, permission: "system:view" },
    ],
  },
];

import { ScanBarcode as ScanIcon } from "lucide-react";

/** Flat lookup used by the topbar breadcrumb and dashboard links. */
export const navItemByPath = new Map<string, NavItem>();
for (const section of navSections) {
  for (const item of section.items) {
    navItemByPath.set(item.to, item);
  }
}
