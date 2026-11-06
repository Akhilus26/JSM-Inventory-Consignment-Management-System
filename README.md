# JSM Inventory & Consignment Management System
> **Jai Sai Maruthi Surgicals (JSM)** – Enterprise Hospital Consignment, Inventory & TallyPrime Integration Platform.

---

## 1. Overview

**JSM Inventory & Consignment Management System** is a mission-critical surgical implants and medical consumables management platform built for **Jai Sai Maruthi Surgicals**. The application automates multi-company inventory tracking, surgical delivery challans, unused implant returns, consumption billing reconciliation, managerial authorizations, field cash collections, and real-time TallyPrime accounting integration.

### Core Architecture Highlights
- **Multi-Company Accounting**: Native support for the three TallyPrime companies:
  1. *Jai Sai Maruthi Surgicals*
  2. *Jaisom Surgical*
  3. *Jaisom Pharma* (Branches: Bangalore, Hyderabad, Calicut)
- **Flexible Location Hierarchy**: Separation of Tally Company, Business Office/Branch, and Physical Stock Godown / Hospital Consignment Shelf.
- **Dynamic Role-Based Access Control (RBAC)**: Fine-grained permissions (6 actions: `view`, `create`, `edit`, `delete`, `approve`, `export` across 17 modules) with company and branch assignment.
- **Sterility & Expiry Tracking**: Batch-level shelf-life monitoring (30, 60, 90 days), barcode scanning, and quarantine controls preventing expired implant issues.
- **Surgery Consignment Workflow**: Seamless cycle from Requisition → Delivery Challan → Intraoperative Sizing Usage → Return of Unused Standby Stock → Billing Confirmation.
- **Bi-directional TallyPrime Integration**: Sync dashboard, pending transmission queue, Daybook voucher receipts, error inspection with live payload editor, and automated retry mechanisms via HTTP XML service port 9000.

---

## 2. Technology Stack

- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Routing**: [TanStack Router](https://tanstack.com/router) (file-based routing with `@tanstack/react-start`)
- **State & Data Fetching**: [TanStack React Query v5](https://tanstack.com/query)
- **Styling & UI**: [Tailwind CSS](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/) / [shadcn/ui](https://ui.shadcn.com/)
- **Visual Analytics**: [Recharts](https://recharts.org/)
- **Forms & Validation**: [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Notifications**: [Sonner](https://sonner.emilkowal.ski/)
- **Testing**: [Vitest](https://vitest.dev/)
- **Build & Server**: [Vite](https://vitejs.dev/) + [Nitro](https://nitro.unjs.io/)

---

## 3. Strict Design Language

The application follows the corporate visual identity of Jai Sai Maruthi Surgicals:
- **Primary Blue**: `#0878D1`
- **Bright Blue**: `#168FE5`
- **Cyan Accent**: `#00AEEF`
- **Dark Navy**: `#071943`
- **Light Slate Background**: `#F4F8FC`
- **Surface Borders**: `#E3EAF2`
- **Typography**: Manrope (clean geometric sans-serif)
- **Theme**: Seamless Light and Navy Dark Mode support with system auto-detection

---

## 4. Module Map & Routes

| Section | Route | Description |
| :--- | :--- | :--- |
| **Authentication** | `/` | Login page with demo credentials and session persistence |
| **Dashboard** | `/dashboard` | Operational metrics, 14-day movement trend chart, attention items |
| **Organisation** | `/godowns` | Companies, Branches, Godowns and structural mapping hub |
| **Access Control** | `/users`<br>`/roles` | User directory, multi-company assignment, 6x17 permission matrix |
| **Masters** | `/products`<br>`/batches`<br>`/suppliers`<br>`/hospitals`<br>`/doctors` | Surgical implants, batch registry, vendor ledgers, hospital accounts, and surgeon directory |
| **Inventory** | `/inventory/stock`<br>`/inventory/receipts`<br>`/inventory/transfers`<br>`/inventory/barcode`<br>`/inventory/damaged`<br>`/inventory/expired`<br>`/inventory/movements` | Stock overview, GRN receipts, inter-godown transfers, barcode scanning, damage quarantine, expiry surveillance, movement logs |
| **Hospital Operations** | `/hospitals/requisitions`<br>`/hospitals/deliveries`<br>`/hospitals/returns`<br>`/hospitals/usage`<br>`/hospitals/billing` | OT requisitions, delivery challans, unused implant returns, consumption sign-off, billing records |
| **Approvals** | `/approvals` | Multi-level authorizations for orders, return credits, write-offs (mandatory rejection reasons) |
| **Cash Collection** | `/cash-collection` | Field cash and cheque collection register, handover status, Tally reconciliation |
| **TallyPrime Sync** | `/tally`<br>`/tally/pending`<br>`/tally/successful`<br>`/tally/failed`<br>`/tally/history` | Sync health overview, queued vouchers, successful Daybook entries, failed payload inspector & retry, audit history |
| **Reports** | `/reports/stock`<br>`/reports/batches`<br>`/reports/deliveries`<br>`/reports/returns`<br>`/reports/movements` | Valuation reports, expiry risk reports, delivery consignment reconciliation, return root-cause analysis, movement audit (CSV exports) |
| **System** | `/system/audit-logs`<br>`/system/settings` | Immutable audit trail with before/after state diff inspector, Tally XML port 9000 endpoints, scheduler, and thresholds |

---

## 5. Development & Testing

### Prerequisites
- Node.js 18+ or 20+
- npm, pnpm, or bun

### Getting Started

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Run local development server
npm run dev

# 3. Open browser at http://localhost:3000
```

### Verification Scripts

```bash
# Run TypeScript strict typecheck (0 errors)
npx tsc --noEmit

# Run automated Vitest test suite (36 tests)
npm run test

# Build production client and Nitro SSR server
npm run build

# Code formatting
npm run format
```

---

## 6. Demo Credentials (Mock Stage)

The frontend includes mock services that mirror the forthcoming FastAPI REST APIs:

| Role | Email | Password | Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@jsm.local` | `Jsm@2026` | Full access across all 3 Tally companies and all branches |
| **Store Keeper** | `storekeeper@jsm.local` | `Jsm@2026` | Inventory management, stock receipts, transfers and barcode scanning |

---

## 7. License & Ownership

Proprietary software developed for **Jai Sai Maruthi Surgicals (JSM)**. All rights reserved.
