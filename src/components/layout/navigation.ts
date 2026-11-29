import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  Package,
  PackageSearch,
  PackageX,
  Receipt,
  RefreshCw,
  ScanBarcode,
  ScrollText,
  Settings,
  ShieldCheck,
  SquareCheckBig,
  Stethoscope,
  Truck,
  Undo2,
  UserCheck,
  Users,
  Warehouse,
  Wifi,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/shared/types/dcms";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Permission required to see this item: "module:action". */
  permission?: string;
  /** Restrict item to specific DCMS roles when set. */
  roles?: AppRole[];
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
        label: "Dashboard",
        to: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard:view",
      },
    ],
  },
  {
    label: "Delivery Challans",
    items: [
      {
        label: "Create DC",
        to: "/challans/create",
        icon: FilePlus2,
        permission: "hospital-transactions:create",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "All DCs",
        to: "/challans",
        icon: ClipboardList,
        permission: "hospital-transactions:view",
      },
      {
        label: "Drafts",
        to: "/challans/drafts",
        icon: FileText,
        permission: "hospital-transactions:create",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Generated",
        to: "/challans/generated",
        icon: FileCheck2,
        permission: "hospital-transactions:view",
      },
      {
        label: "Failed Requests",
        to: "/challans/failed",
        icon: AlertTriangle,
        permission: "hospital-transactions:view",
        roles: ["ADMIN", "OPERATOR"],
      },
    ],
  },
  {
    label: "Products",
    items: [
      {
        label: "Product Search",
        to: "/products/search",
        icon: PackageSearch,
        permission: "products:view",
      },
      {
        label: "Barcode Scanner",
        to: "/products/scanner",
        icon: ScanBarcode,
        permission: "products:view",
      },
      {
        label: "Product Catalog",
        to: "/products",
        icon: Package,
        permission: "products:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Batches & Expiry",
        to: "/batches",
        icon: Layers,
        permission: "products:view",
        roles: ["ADMIN", "OPERATOR"],
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Deliveries",
        to: "/hospitals/deliveries",
        icon: Truck,
        permission: "hospital-transactions:view",
      },
      {
        label: "Requisitions",
        to: "/hospitals/requisitions",
        icon: FileText,
        permission: "hospital-transactions:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Returns",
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
        label: "Synchronization",
        to: "/operations/sync",
        icon: Wifi,
        permission: "hospital-transactions:view",
      },
      {
        label: "Stock Overview",
        to: "/inventory/stock",
        icon: Boxes,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Stock Receipts",
        to: "/inventory/receipts",
        icon: ClipboardList,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Stock Transfers",
        to: "/inventory/transfers",
        icon: ArrowLeftRight,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Damaged Stock",
        to: "/inventory/damaged",
        icon: PackageX,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Expired Stock",
        to: "/inventory/expired",
        icon: CalendarX,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Movement History",
        to: "/inventory/movements",
        icon: History,
        permission: "inventory:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      {
        label: "Billing Records",
        to: "/hospitals/billing",
        icon: Receipt,
        permission: "hospital-transactions:view",
        roles: ["ADMIN"],
      },
      {
        label: "Approvals",
        to: "/approvals",
        icon: ShieldCheck,
        permission: "approvals:view",
        roles: ["ADMIN"],
      },
    ],
  },
  {
    label: "TallyPrime Integration",
    items: [
      { label: "Sync Dashboard", to: "/tally", icon: RefreshCw, permission: "tally:view", roles: ["ADMIN"] },
      { label: "Pending Sync", to: "/tally/pending", icon: Clock, permission: "tally:view", roles: ["ADMIN"] },
      { label: "Successful Sync", to: "/tally/successful", icon: CheckCircle2, permission: "tally:view", roles: ["ADMIN"] },
      { label: "Failed Sync", to: "/tally/failed", icon: XCircle, permission: "tally:view", roles: ["ADMIN"] },
      { label: "Sync History", to: "/tally/history", icon: ListChecks, permission: "tally:view", roles: ["ADMIN"] },
    ],
  },
  {
    label: "Master Data",
    items: [
      { label: "Hospitals", to: "/hospitals", icon: Building2, permission: "hospitals:view" },
      {
        label: "Delivery Personnel",
        to: "/master/delivery-personnel",
        icon: UserCheck,
        permission: "hospitals:view",
        roles: ["ADMIN", "OPERATOR"],
      },
      { label: "Doctors", to: "/doctors", icon: Stethoscope, permission: "hospitals:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Suppliers", to: "/suppliers", icon: Truck, permission: "suppliers:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Godowns", to: "/godowns", icon: Warehouse, permission: "godowns:view", roles: ["ADMIN", "OPERATOR"] },
    ],
  },
  {
    label: "Reports",
    items: [
      { label: "Stock Reports", to: "/reports/stock", icon: BarChart3, permission: "reports:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Batch & Expiry Reports", to: "/reports/batches", icon: CalendarClock, permission: "reports:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Delivery Reports", to: "/reports/deliveries", icon: Truck, permission: "reports:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Returns Reports", to: "/reports/returns", icon: Undo2, permission: "reports:view", roles: ["ADMIN", "OPERATOR"] },
      { label: "Movement Reports", to: "/reports/movements", icon: History, permission: "reports:view", roles: ["ADMIN", "OPERATOR"] },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users", to: "/users", icon: Users, permission: "users:view", roles: ["ADMIN"] },
      { label: "Roles & Permissions", to: "/roles", icon: ShieldCheck, permission: "roles:view", roles: ["ADMIN"] },
      { label: "Audit Logs", to: "/system/audit-logs", icon: ScrollText, permission: "system:view", roles: ["ADMIN"] },
      { label: "Settings", to: "/system/settings", icon: Settings, permission: "system:view", roles: ["ADMIN"] },
    ],
  },
];

/** Flat lookup used by the topbar breadcrumb and dashboard links. */
export const navItemByPath = new Map<string, NavItem>();
for (const section of navSections) {
  for (const item of section.items) {
    navItemByPath.set(item.to, item);
  }
}
