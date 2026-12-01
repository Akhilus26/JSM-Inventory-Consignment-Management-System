# JSM Inventory & Consignment Management System — Project Context & Architectural Guide

> **Enterprise Platform for Jai Sai Maruthi Surgicals (JSM)**  
> Multi-Company Surgical Implants Consignment, Inventory Surveillance, Managerial Authorizations, and Bi-directional TallyPrime Accounting Integration.

---

## 1. Executive Summary & Purpose

The **JSM Inventory & Consignment Management System** is a mission-critical web application built specifically for **Jai Sai Maruthi Surgicals (JSM)** — a premier surgical implants, orthopaedic prosthesis, and medical devices distributor operating across South India.

Unlike traditional FMCG or standard e-commerce inventory, surgical implant distribution has strict real-world complexities:
1. **Intraoperative Standby Sizing**: Surgeons require multiple implant sizes delivered to the Operation Theatre (OT) on standby (e.g., Femoral Stems in sizes 3, 4, and 5) because the exact bone cavity fit is determined only during the active surgery.
2. **Partial Consumption & Sterile Returns**: Only the implanted unit is consumed and billed. The unconsumed standby implants must be inspected for sterile packaging integrity, logged, and returned to godown inventory.
3. **Sterility & Shelf-Life Surveillance**: Every batch carries an immutable sterility expiration date. Implanting an expired unit is life-threatening; items approaching expiry (30, 60, 90 days) must be proactively monitored, quarantined, or returned to suppliers.
4. **Multi-Company & Multi-Branch Accounting**: JSM operates across three distinct TallyPrime accounting legal entities, with inventory physically dispersed across central godowns, branch stock points, and hospital-based consignment shelves.
5. **Real-time Accounting Synchronization**: Every Good Receipt Note (GRN), delivery challan, credit note for returns, and final tax invoice must synchronize seamlessly with TallyPrime without human double-entry (cash collections, payment tracking, and financial transactions are handled strictly within TallyPrime).

---

## 2. What Has Been Done In This Project

This project delivers a production-grade, enterprise-ready React 19 single-page application built on top of modern frontend engineering standards:

### 1. Technology Foundation & Clean Modern Stack
- **Framework**: React 19 + TypeScript (strict mode with `0` type errors and `exactOptionalPropertyTypes`).
- **Routing**: React Router (`react-router-dom` v7) providing SPA routing, role-based guards (`ADMIN`, `OPERATOR`, `DELIVERY_PERSONNEL`), and 40+ DCMS & consignment routes.
- **Client State & Offline Persistence**: Zustand v5 (`useAuthStore`, `useUIStore`, `useDCWorkflowStore`, `useOfflineSyncStore`) with localStorage persistence for drafts and offline scan queues.
- **Server State & API Communication**: TanStack React Query v5 + centralised Axios client (`src/infrastructure/api/client.ts`) with Bearer token attachment, single-flight token refresh (`/auth/refresh`), and request cancellation.
- **Styling & UI Components**: Tailwind CSS v4 + Radix UI primitives / shadcn/ui components + Lucide React icons + Sonner toast notifications.
- **Design System**: Official JSM brand theme (Primary Navy `#071943`, Royal Blue `#0878D1`, Cyan Accent `#00AEEF`, Light Slate `#F4F8FC`) with dark/light theme switching.
- **Barcode Scanning**: Bluetooth/USB HID keyboard-wedge capture + ZXing (`@zxing/browser` & `@zxing/library`) tablet camera fallback + GS1 DataMatrix / GS1-128 Application Identifier parser.
- **Visual Analytics**: Recharts for trend charts, status breakdowns, and operational metrics.
- **Form Handling & Validation**: React Hook Form + Zod schema validation.
- **Build System**: Clean standalone Vite 8 SPA (`index.html` + `src/main.tsx`) decoupled from external vendor frameworks or telemetry.
- **Brand Identity**: Authentic JSM logo (`jsm-logo.png`) bundled locally, with crisp vector SVG (`favicon.svg`) and anti-aliased PNG (`favicon.png`) favicons.

### 2. Multi-Company & Kerala Operations Rollout Structure
- Full native support for the three core Tally companies:
  1. **Jai Sai Maruthi Surgicals (`JSM`)** – Thiruvananthapuram
  2. **Jaisom Surgical (`JSS`)** – Ernakulam
  3. **Jaisom Pharma (`JSP`)** – Calicut / Central
- **Kerala Rollout Scope**: Physical inventory operations in Phase 1 are strictly limited to Kerala across 4 active godowns:
  - `WH-TVM-01` (Trivandrum Central Godown – Primary Logistics & Implant Depot)
  - `WH-TVM-02` (Trivandrum Transit Godown – Secondary Buffer & Transit Staging)
  - `WH-EKM-01` (Ernakulam Hub Godown – Central Kerala Operations)
  - `WH-CLT-01` (Calicut Depot Godown – North Kerala Operations)
- **Excluded Depots**: Bangalore (`WH-BLR-01`) and Hyderabad (`WH-HYD-01`) depots are explicitly marked inactive and excluded from the initial rollout.
- **Decoupled Architecture**: Company, branch, and physical godown are strictly separate concepts with configurable mappings (no hardcoded 1-to-1 assumptions).

### 3. User Management & Access Control Scoping
- **Super Admin Exclusivity**: Only Super Admin can provision users and configure system roles/permissions. Protected by permission guards and visual security banners.
- **Multi-Company Assignments**: Staff members can be assigned access to one, two, or all three Tally companies (`JSM`, `JSS`, `JSP`).
- **Product Category / Entity Scopes**: Granular access scoping by product divisions (`Trauma`, `TTK`, `S&A (Disposables)`).
- **Kerala Godown Allocations**: Users can be assigned specific active Kerala godowns, with Trivandrum core logistics personnel overseeing inventory allocations statewide across Kerala.
- **Fine-Grained Permissions**: Strict separation of permissions (`view`, `create`, `edit`, `delete`, `approve`, `export`) across 16 system modules.

### 4. Stock Movement & Transfer Approvals
- Every physical inter-godown stock transfer requires a formal managerial authorization workflow:
  - Statuses: `pending-approval` → `approved` → `in-transit` → `completed` (or `rejected`).
  - Rejection requires entering a mandatory reason recorded in the immutable audit trail.
  - Transfer details modal provides full audit information (`approvedBy`, `approvedAt`, `dispatchedAt`, `completedAt`).
- **Strict Prohibition on Hospital-to-Hospital Transfers**: Direct transfer of unused surgical implants between hospitals is strictly prohibited. Unused stock must return to a company godown first.

### 5. Hospital Delivery Challans (DC) with Patient Traceability
- Delivery Challans require mandatory non-clinical traceability fields:
  - `Patient Name`: Primary patient identifier for surgery matching.
  - `Hospital Reference Number (MRN / GRN)`: Medical Record Number or hospital Goods Receipt Number.
  - Strictly non-clinical: collects no diagnoses, medical history, or clinical records.
- Simulated barcode scanning capability for fast batch/GTIN mobile capture.
- Real-time tracking from challan generation to delivery acknowledgement.

### 6. Hospital Stock Surveillance & Multi-Stage Returns
- Distinct stock categorization across the entire operational lifecycle:
  1. Available stock in company godowns.
  2. Consignment stock delivered to hospitals.
  3. Confirmed consumed stock.
  4. Unused stock awaiting physical return (`pending-pickup`).
  5. Stock physically received at godown (`received-at-godown`).
  6. Quarantined / damaged stock.
- **Physical Inspection Gate**: Unused standby items are NOT automatically returned to available inventory. They must be physically received at a company godown, undergo sterile blister packaging quality inspection, and only if packaging is `intact` are they restocked; if `compromised` or `opened`, they are routed to quarantine with root-cause documentation.

### 7. Exclusion of Cash and Financial Operations
- Cash collection, payment tracking, and financial settlement workflows are completely outside this application.
- Handled exclusively within corporate TallyPrime by corporate accounting staff.
- All cash collection screens, navigation items, routes, and approval categories have been completely removed.

### 8. Bi-directional TallyPrime Integration
- Architecture prepared for TallyPrime v6 and forthcoming v7 upgrade.
- Live sync dashboard monitoring 3 Tally companies on port 9000.
- Queued transmissions, success Daybook logs, and an in-browser XML payload inspector with live retry capability for failed syncs.

### 9. Analytical Reporting & CSV Exports
- Filterable valuation reports, batch shelf-life analysis, delivery consignment performance, return root-cause reports, and comprehensive CSV export utilities.

### 10. Immutable Audit Trail & System Configuration
- Tamper-evident audit logs capturing user, IP, action, entity, and deep before/after JSON diffs.
- Central system configuration for Tally HTTP XML endpoints, scheduler frequencies, and auto-approval thresholds.

### 11. Automated Testing & Reliability
- 35 Vitest automated unit tests verifying complete route resolution and layout integrity.
- Zero TypeScript warnings or compilation errors (`npx tsc --noEmit`).

### 12. Zero Hardcoded Business Data & Strict API Service Layer Isolation
- **100% Dynamic UI**: Every dropdown, company selector, godown picker, user assignment, filter, and dashboard metric is 100% API-driven via React Query (`useQuery`), with zero hardcoded business records anywhere in frontend UI components or routes.
- **Zero Direct Mock Imports**: All UI components communicate strictly through typed methods in `src/api/*.api.ts`. No feature, component, or route imports from `src/api/mock/*`.
- **Centralized Domain Types**: All domain interfaces and DTOs (`ManagedUser`, `AccessRole`, `ProductCategory`, `HospitalDeliveryChallan`, `StockTransfer`, `TallyRecord`, etc.) reside in `src/types/index.ts`, cleanly decoupled from mock implementations.
- **Externalized Database Seeds**: Production business seed data is maintained strictly outside the frontend project in `database/seeds/jsm_initial_seed.json`. Frontend TypeScript files contain only generic, neutral mock adapters for development simulation prior to FastAPI connection.
- **Drop-in Backend Readiness**: When the FastAPI REST API is connected, only the adapter functions in `src/api/*.api.ts` require HTTP endpoint routing; zero UI components or page files need to be modified.

---

## 3. High-Level Architecture & Modules Overview

The platform is structured into **8 functional areas** comprising **16 core modules** and **35 distinct web routes**:

```
├── 1. Dashboard (1 Route)
│    └── /dashboard
├── 2. Master Management (8 Routes)
│    ├── /users
│    ├── /roles
│    ├── /suppliers
│    ├── /products
│    ├── /batches
│    ├── /hospitals
│    ├── /doctors
│    └── /godowns
├── 3. Inventory Management (7 Routes)
│    ├── /inventory/stock
│    ├── /inventory/receipts
│    ├── /inventory/transfers
│    ├── /inventory/barcode
│    ├── /inventory/damaged
│    ├── /inventory/expired
│    └── /inventory/movements
├── 4. Hospital Transactions / Consignment (5 Routes)
│    ├── /hospitals/requisitions
│    ├── /hospitals/deliveries
│    ├── /hospitals/returns
│    ├── /hospitals/usage
│    └── /hospitals/billing
├── 5. Operations & Approvals (1 Route)
│    └── /approvals
├── 6. TallyPrime Integration (5 Routes)
│    ├── /tally
│    ├── /tally/pending
│    ├── /tally/successful
│    ├── /tally/failed
│    └── /tally/history
├── 7. Reports & Valuation (5 Routes)
│    ├── /reports/stock
│    ├── /reports/batches
│    ├── /reports/deliveries
│    ├── /reports/returns
│    └── /reports/movements
└── 8. System & Security (2 Routes)
     ├── /system/audit-logs
     └── /system/settings
```

---

## 4. Detailed Module Breakdown & How Each Works

### Module 1: Dashboard (`/dashboard`)
* **Permission Area**: `dashboard:view`
* **Purpose**: Serves as the operational flight deck for executives, store managers, and dispatchers.
* **How It Works**:
  - Displays strictly operational KPI metric cards: Total Stock Valuation, Low Stock Alerts, Deliveries in Transit, and Pending Tally Vouchers (no cash or payment metrics).
  - **Active Kerala Godown Operations**: Live capacity, active status, and physical implant inventory distribution across Kerala rollout locations (`WH-TVM-01`, `WH-TVM-02`, `WH-EKM-01`, `WH-CLT-01`).
  - Interactive 14-day delivery vs. return movement trend chart using Recharts.
  - "Attention Required" widget highlighting near-expiry implants (<30 days), failed Tally synchronizations, and pending managerial authorizations.
  - Recent activity feed showing user actions and system status events.

### Module 2: Organisation Management (`/godowns` - Organisation Hub)
* **Permission Area**: `organisation:view`, `organisation:edit`
* **Purpose**: Manages JSM's corporate hierarchy across 3 legal entities, regional branches, and physical warehouses.
* **How It Works**:
  - Lists and manages the 3 Tally legal entities (`JSM`, `JSS`, `JSP`) with GSTIN, address, and legal Tally names.
  - **Kerala Rollout Scope**: Displays operational status banners highlighting Phase 1 Kerala rollout (Trivandrum Central `WH-TVM-01`, Trivandrum Transit `WH-TVM-02`, Ernakulam Hub `WH-EKM-01`, Calicut Depot `WH-CLT-01`) and clearly flags Bangalore (`WH-BLR-01`) and Hyderabad (`WH-HYD-01`) as excluded from initial rollout.
  - **Decoupled Architecture**: Company legal entity, business branch, and physical godown are strictly separated to support configurable assignments rather than fixed 1-to-1 mappings.
  - Manages physical locations with type categorization:
    1. `central-warehouse`: Primary distribution hubs.
    2. `branch-godown`: Regional secondary storage.
    3. `hospital-consignment`: Consignment stock held physically on hospital premises.

### Module 3: User Directory (`/users`)
* **Permission Area**: `users:view`, `users:create`, `users:edit`, `users:delete`
* **Purpose**: Administers internal staff identities, credentials, active status, and organizational access boundaries.
* **How It Works**:
  - **Super Admin Exclusivity**: Protected by role guards; only Super Admin users have access to create, edit, or configure users.
  - **Multi-Company Scoping**: Supports assigning staff members to any combination of the 3 Tally companies (`JSM`, `JSS`, `JSP`).
  - **Product Category Scoping**: Allows restricting staff visibility by product divisions (`Trauma`, `TTK`, `S&A (Disposables)`).
  - **Kerala Godown Allocations**: Assigns staff to specific active Kerala godowns. Trivandrum core logistics personnel oversee allocations and movements statewide.
  - Granular action permissions (`view`, `create`, `edit`, `delete`, `approve`, `export`) maintained independently from company and location scopes.

### Module 4: Roles & Access Control (`/roles`)
* **Permission Area**: `roles:view`, `roles:create`, `roles:edit`, `roles:delete`
* **Purpose**: Configures dynamic Role-Based Access Control (RBAC) rules.
* **How It Works**:
  - **Super Admin Exclusivity**: Only Super Admin can manage system roles and permissions, enforced with security control banners.
  - Pre-seeded with system roles: `Super Admin` (wildcard `*` permissions) and `Store Keeper` (inventory and master management).
  - Admins can create custom roles (e.g., `Field Dispatcher`, `Hospital Coordinator`, `Accountant`).
  - Interactive **6 × 16 Permission Matrix**: Grants or revokes `view`, `create`, `edit`, `delete`, `approve`, and `export` across each of the 16 modules.
  - System roles are protected from deletion to preserve operational continuity.

### Module 5: Supplier Registry (`/suppliers`)
* **Permission Area**: `suppliers:view`, `suppliers:create`, `suppliers:edit`, `suppliers:delete`
* **Purpose**: Manages implant manufacturers and consumable vendors.
* **How It Works**:
  - Records vendor company name, contact person, phone, email, and city.
  - Links vendor records to their respective **Tally Ledger Reference** for automated Accounts Payable synchronisation.
  - Scoped by company so specific vendors can be associated with `JSM`, `JSS`, or `JSP`.

### Module 6: Product Catalog (`/products`)
* **Permission Area**: `products:view`, `products:create`, `products:edit`, `products:delete`
* **Purpose**: Master registry of surgical implants, prostheses, instruments, and consumables.
* **How It Works**:
  - Stores product code (e.g., `HIP-STM-04`), product name, medical category (Orthopaedic Implants, Bone Cements, Trauma Plates), and unit of measurement (`PCS`, `BOX`, `SET`).
  - Cross-references Tally Stock Item masters to ensure 100% item name parity during XML synchronization.
  - Provides quick search, category filtering, and direct links to batch records.

### Module 7: Batches & Expiry Surveillance (`/batches`)
* **Permission Area**: `batches:view`, `batches:create`, `batches:edit`
* **Purpose**: Batch-level inventory tracking for sterility and shelf-life compliance.
* **How It Works**:
  - Tracks specific batch numbers, manufactured dates, expiry dates, current quantities, and godown locations.
  - Dynamic status calculation:
    - `available`: Valid sterility > 90 days.
    - `near-expiry`: Sterility expiring within 30–90 days (amber warning).
    - `expired`: Expired batch (red alert; automatically locked from requisition packing).
  - Quick filters allow dispatchers to avoid dispatching near-expiry units unless explicitly authorized.

### Module 8: Hospital Accounts (`/hospitals`)
* **Permission Area**: `hospitals:view`, `hospitals:create`, `hospitals:edit`, `hospitals:delete`
* **Purpose**: Manages customer profiles for healthcare institutions, medical colleges, and specialty clinics.
* **How It Works**:
  - Stores hospital legal name, city, address, primary OT contact person, and phone number.
  - Associates the hospital with its corresponding **Tally Sundry Debtor Ledger** name.
  - Tracks whether the hospital has an on-site consignment shelf or operates purely on per-case delivery challans.

### Module 9: Surgeon Directory (`/doctors`)
* **Permission Area**: `doctors:view`, `doctors:create`, `doctors:edit`, `doctors:delete`
* **Purpose**: Maintains profiles of operating surgeons requesting specific implant preferences.
* **How It Works**:
  - Records surgeon name, specialty (e.g., Orthopaedics, Spine Surgery, Joint Replacement), phone, and email.
  - Links doctors to their affiliated hospitals so OT requisitions can be pre-filtered by hospital consultants.

### Module 10: Godowns & Stock Locations (`/godowns`)
* **Permission Area**: `godowns:view`, `godowns:create`, `godowns:edit`, `godowns:delete`
* **Purpose**: Physical and logical warehouse mapping.
* **How It Works**:
  - Configures stock locations and associates them with physical addresses and in-charge storekeepers.
  - Differentiates between primary warehouses, transit buffers, and hospital consignment godowns.
  - Active locations in Phase 1: `WH-TVM-01` (Central), `WH-TVM-02` (Transit), `WH-EKM-01` (Hub), `WH-CLT-01` (Depot).

### Module 11: Inventory Management (`/inventory/*`)
* **Permission Area**: `inventory:view`, `inventory:create`, `inventory:edit`, `inventory:delete`
* **Comprises 7 Specialized Sub-Modules**:
  1. **Stock Overview (`/inventory/stock`)**: Comprehensive table of all items on hand across all godowns, with quick-scope tabs (`All Stock`, `Company Godowns`, `Hospital Consignment Shelves`, `Damaged / Quarantined`) and search by product, batch, or godown.
  2. **Stock Receipts / GRN (`/inventory/receipts`)**: Goods Receipt Note recording vendor inbound shipments, verifying received quantities, batch numbers, and expiry dates before committing them to available stock.
  3. **Stock Transfers (`/inventory/transfers`)**: Inter-godown transfers with mandatory managerial approval workflow (`pending-approval` → `approved` → `in-transit` → `completed` or `rejected` with mandatory reason). **Direct hospital-to-hospital transfers of unused implants are strictly prohibited.**
  4. **Barcode Scanning (`/inventory/barcode`)**: Live camera and handheld barcode scanner interface to decode implant GTIN/batch barcodes, verify item authenticity, and check expiry status on the spot.
  5. **Damaged Stock Quarantine (`/inventory/damaged`)**: Quarantines damaged packs or compromised sterility items with mandatory reason capture (`Package Seal Broken`, `Sterility Compromised`, `Dropped / Dent`, `Supplier Defect`).
  6. **Expired Stock (`/inventory/expired`)**: Dedicated monitor for expired implants preventing accidental dispatch, with write-off authorization requests.
  7. **Stock Movements (`/inventory/movements`)**: Tamper-evident ledger recording every stock fluctuation (`receipt`, `transfer`, `delivery`, `return`, `adjustment`) with user and timestamp attribution.

### Module 12: Hospital Transactions / Consignment Lifecycle (`/hospitals/*`)
* **Permission Area**: `hospital-transactions:view`, `hospital-transactions:create`, `hospital-transactions:edit`, `hospital-transactions:delete`
* **The Core Business Workflow of the Application**:
  1. **Requisitions (`/hospitals/requisitions`)**:
     - Hospital OT coordinator calls or sends request for an upcoming surgery.
     - Staff enters surgery date, patient reference, surgeon, and required implant sizes plus standby sizes.
     - Status: `pending` → `packed` → `dispatched` → `completed`.
  2. **Deliveries / Challans (`/hospitals/deliveries`)**:
     - Generates delivery challans (`DC-XXXX`) with mandatory non-clinical patient traceability:
       - **Patient Name**: Identifies surgery case.
       - **Hospital Reference Number (MRN / GRN)**: Hospital chart or goods receipt reference.
     - Simulated barcode scanning capability for fast item and batch addition.
     - Assigns field delivery staff and tracks real-time status (`pending`, `in-transit`, `delivered`, `acknowledged`).
     - Includes printable Challan preview with complete patient and hospital reference metadata.
  3. **Item Returns (`/hospitals/returns`)**:
     - After surgery, unconsumed standby items are logged for return (`RTN-XXXX`).
     - **Hospital-to-Hospital Prohibition**: Returns MUST target a company godown; transfers between hospitals are blocked.
     - **Multi-Stage Physical Quality Inspection**:
       1. Created in `pending-pickup`.
       2. Delivery personnel receive item at company godown (`received-at-godown`).
       3. Storekeeper conducts sterile packaging inspection:
          - If packaging is **Intact**: Status moves to `inspected-and-approved` and item is restocked to available inventory.
          - If packaging is **Compromised / Opened**: Status moves to `quarantined` with mandatory root-cause reason; item is NOT restocked.
  4. **Usage Confirmation (`/hospitals/usage`)**:
     - Final sign-off record (`UC-XXXX`) confirming exactly which implant(s) were implanted into the patient.
     - Automatically populates Patient Name and MRN/GRN from the originating Delivery Challan.
     - Reconciles: `Quantity Delivered` - `Quantity Returned` = `Quantity Consumed`.
     - Certified by hospital OT technician or operating surgeon.
  5. **Billing Records (`/hospitals/billing`)**:
     - Converts confirmed usage into formal billing records (`INV-XXXX`).
     - Pre-stages confirmed consumption line items with estimated tax values for TallyPrime sales voucher export without cash forms.

### Module 13: Operations & Approvals (`/approvals`)
* **Permission Area**: `approvals:view`, `approvals:approve`
* **Purpose**: Multi-level managerial authorizations preventing unauthorized stock movements, write-offs, or credits.
* **How It Works**:
  - Categories: `order`, `return`, `damaged-stock`, `stock-adjustment`, `stock-transfer`.
  - Authorizers can inspect request details, attached delivery references, and monetary value.
  - One-click **Approve** or **Reject**; rejection requires entering a mandatory reason to ensure audit compliance.
  - Cash collections are completely excluded; financial collections remain in TallyPrime.

### Module 14: TallyPrime Integration (`/tally/*`)
* **Permission Area**: `tally:view`, `tally:create`, `tally:edit`
* **Purpose**: Bi-directional communication with local TallyPrime XML Server (Port 9000).
* **Comprises 5 Synchronisation Views**:
  1. **Sync Dashboard (`/tally`)**: Real-time health monitor displaying online/offline status, endpoint URL, and success/fail counts for each company (`JSM`, `JSS`, `JSP`).
  2. **Pending Sync (`/tally/pending`)**: Queue of outbound vouchers waiting to be transmitted.
  3. **Successful Sync (`/tally/successful`)**: Completed Daybook entries with Tally Master ID and voucher numbers.
  4. **Failed Sync (`/tally/failed`)**: Failed transmissions with error messages, an interactive XML payload viewer, and a live **Retry Sync** action.
  5. **Sync History (`/tally/history`)**: Chronological audit trail of all synchronization attempts.

### Module 15: Reports & Analytics (`/reports/*`)
* **Permission Area**: `reports:view`, `reports:export`
* **Purpose**: Strategic valuation, regulatory compliance, and operational reconciliation.
* **Features 5 Comprehensive Reports**:
  1. **Stock Reports (`/reports/stock`)**: Valuation by godown, total unit count, and category breakdown with CSV export.
  2. **Batch & Expiry Reports (`/reports/batches`)**: Time-to-expiry risk analysis (30, 60, 90+ days) enabling timely returns to suppliers.
  3. **Delivery Reports (`/reports/deliveries`)**: Consignment volume per hospital, transit turnaround times, and delivery performance.
  4. **Returns Reports (`/reports/returns`)**: Analysis of return rates and root-cause inspection (standby unconsumed vs. defect).
  5. **Movement Reports (`/reports/movements`)**: Immutable chronological inventory ledger for statutory audit compliance.

### Module 16: System & Security (`/system/*`)
* **Permission Area**: `system:view`, `system:edit`
* **Purpose**: Platform maintenance, audit surveillance, and backend integration tuning.
* **Features**:
  1. **Audit Logs (`/system/audit-logs`)**: Complete audit trail recording every state change with actor, IP address, module, and an interactive **JSON State Diff Inspector** showing before and after data snapshots.
  2. **Settings (`/system/settings`)**: Tally HTTP endpoints per company, auto-sync intervals (e.g. 15 mins), approval monetary thresholds (e.g. ₹50,000), and audit retention settings.

---

## 5. Surgery Consignment Workflow Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Hospital as Hospital OT / Doctor
    actor Coordinator as JSM Coordinator
    actor Store as Godown Storekeeper
    actor Delivery as Field Delivery Staff
    actor Surgeon as Operating Surgeon
    actor Accounts as JSM Accounts / Tally

    Hospital->>Coordinator: Request surgery implants (e.g., Hip Stem Sizes 3, 4, 5)
    Coordinator->>Coordinator: Create Requisition (RQ-2026-XXXX)
    Coordinator->>Store: Generate Delivery Challan (DC-2026-XXXX)<br/>(Mandatory Patient Name & Hospital MRN/GRN)
    Store->>Store: Pick & Pack verified sterile batches (Barcode Scan)
    Store->>Delivery: Handover package with Challan
    Delivery->>Hospital: Deliver implants to OT buffer
    Hospital->>Delivery: Acknowledge Challan receipt
    
    Note over Surgeon: Surgery Performed:<br/>Size 4 implanted (Consumed)<br/>Sizes 3 & 5 unconsumed (Standby)
    
    Note over Hospital,Store: Direct hospital-to-hospital transfer is strictly prohibited.<br/>Unused standby items must return to company godown.
    
    Hospital->>Delivery: Handover standby implants for return (RTN-2026-XXXX)
    Delivery->>Store: Physical return delivered to Company Godown (received-at-godown)
    Store->>Store: Sterile Packaging Quality Inspection:<br/>• Intact Blister -> Restock to Godown Inventory<br/>• Damaged / Opened -> Route to Quarantine (Reason logged)
    
    Hospital->>Coordinator: Usage Confirmation (UC-2026-XXXX) for Size 4<br/>(Auto-linked to Patient Name & MRN/GRN)
    Coordinator->>Accounts: Generate Billing Record (INV-2026-XXXX)
    Accounts->>Tally: Sync Sales Voucher to TallyPrime via XML Port 9000
    Tally-->>Accounts: Return Tally Master ID (Sync Success)
```

---

## 6. Dynamic Role-Based Access Control (RBAC) Matrix

| Module Key | Display Name | View | Create | Edit | Delete | Approve | Export |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `dashboard` | Dashboard | ✅ | — | — | — | — | — |
| `organisation` | Organisation & Branches | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `users` | User Directory | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `roles` | Roles & Permissions | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `suppliers` | Supplier Registry | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `products` | Product Catalog | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `batches` | Batch & Expiry Tracking | ✅ | ✅ | ✅ | — | — | ✅ |
| `hospitals` | Hospital Accounts | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `doctors` | Surgeon Directory | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `godowns` | Godowns & Stock Locations | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `inventory` | Inventory Management | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `hospital-transactions` | Surgery Consignments | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| `approvals` | Management Authorizations | ✅ | — | — | — | ✅ | ✅ |
| `tally` | TallyPrime Integration | ✅ | ✅ | ✅ | — | — | ✅ |
| `reports` | Reports & Analytics | ✅ | — | — | — | — | ✅ |
| `system` | System Audit & Settings | ✅ | — | ✅ | — | — | ✅ |

*Note: The `Super Admin` role carries the wildcard permission `*`, which bypasses granular checks across all actions.*

---

## 7. Directory Structure & Key Files

```
JSM-Inventory-Consignment-Management-System/
├── public/
│   ├── favicon.ico              # Standard fallback favicon
│   ├── favicon.png              # High-resolution PNG favicon
│   ├── favicon.svg              # Crisp vector SVG favicon
│   ├── jsm-logo.png             # Official JSM brand logo
│   └── robots.txt               # Crawler directives
├── src/
│   ├── api/                     # Backend API contracts & Mock services
│   │   ├── client.ts            # Axios client with Bearer auth interceptors
│   │   ├── auth.api.ts          # Authentication endpoints
│   │   ├── inventory.api.ts     # Stock, GRN, transfers & damage endpoints
│   │   ├── hospital-transactions.api.ts # Consignment cycle endpoints
│   │   ├── tally.api.ts         # Tally XML synchronization endpoints
│   │   ├── organisation.api.ts  # Companies, branches & godowns
│   │   ├── masters.api.ts       # Products, batches, suppliers, hospitals
│   │   ├── reports.api.ts       # Analytical aggregation services
│   │   └── mock/                # Rich mock data mirroring forthcoming FastAPI models
│   ├── components/              # Shared UI components
│   │   ├── access-management/   # Users and Roles management screens (Super Admin only)
│   │   ├── common/              # Logo, status badges, empty states
│   │   ├── layout/              # AppSidebar, Topbar, Navigation configuration
│   │   └── ui/                  # Radix UI + shadcn primitive components
│   ├── features/                # Domain-specific feature modules
│   │   ├── approvals/           # Managerial authorization center (transfers, returns, write-offs)
│   │   ├── hospital-transactions/# Requisitions, deliveries, returns, usage, billing
│   │   ├── inventory/           # Stock, receipts, transfers, barcode, damaged
│   │   ├── masters/             # Product, batch, hospital, doctor registers
│   │   ├── organisation/        # Multi-company hub and Kerala godown setup
│   │   ├── reports/             # Analytical report pages
│   │   ├── system/              # Audit log viewer and system settings
│   │   └── tally-integration/   # Health dashboard, queues and failed XML editor
│   ├── lib/                     # Utilities and application core
│   │   ├── auth-store.ts        # Client session and permission evaluation
│   │   ├── export-csv.ts        # High-performance CSV export engine
│   │   ├── theme.tsx            # Theme provider (Light / Dark mode)
│   │   └── utils.ts             # Tailwind class merging and formatters
│   ├── routes/                  # TanStack Start file-based routing
│   │   ├── __root.tsx           # Application HTML shell, head meta, font loaders
│   │   ├── index.tsx            # Login page with demo credentials
│   │   └── _authenticated/      # Layout wrapper protecting all 34 inner routes
│   ├── test/                    # Automated testing suite
│   │   ├── app-routing.test.tsx # 35 Vitest routing integration tests
│   │   └── setup.ts             # Test environment configuration
│   ├── routeTree.gen.ts         # TanStack router auto-generated route tree
│   ├── styles.css               # Global CSS, Tailwind v4 theme variables
│   └── types/                   # Unified TypeScript domain definitions
│       └── index.ts
├── context.md                   # Comprehensive project documentation (this file)
├── package.json                 # Project dependencies and script definitions
├── tsconfig.json                # Strict TypeScript configuration
└── vite.config.ts               # Standalone Vite + TanStack Start build configuration
```

---

## 8. Development & Verification Guide

### Prerequisites
- **Node.js**: v18.0.0 or v20.0.0+ (LTS recommended)
- **Package Manager**: `npm` (v10+), `pnpm`, or `bun`

### Setup Instructions

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start the local development server
npm run dev

# 3. Access the application in your browser
# URL: http://localhost:3000
```

### Verification Scripts

```bash
# Run strict TypeScript validation (Must return 0 errors)
npx tsc --noEmit

# Run automated Vitest test suite (All 35 tests must pass)
npm run test

# Compile production client bundle & SSR server
npm run build
```

---

## 9. Demo Credentials (Mock Stage)

The application includes pre-configured credentials representing real-world operational personas:

| Role | Email | Password | Allowed Scope | Key Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@jsm.local` | `Jsm@2026` | All 3 Companies, All Godowns | Full wildcard `*` permissions; user & role provisioning, statewide audit review, Tally reconfiguration. |
| **Store Keeper** | `storekeeper@jsm.local` | `Jsm@2026` | Central Warehouse (`WH-TVM-01`) | Daily stock receipts (GRN), transfer packing & dispatch, barcode verification, packing challans, damage logging. |
| **Logistics Lead** | `logistics@jsm.local` | `Jsm@2026` | Trivandrum Central (`WH-TVM-01`, `WH-TVM-02`) | Kerala statewide stock movement approvals, delivery allocation, and consignment returns tracking. |
| **Ernakulam Incharge**| `ernakulam@jsm.local` | `Jsm@2026` | Ernakulam Hub (`WH-EKM-01`) | Central Kerala implant transfers, local OT deliveries, hospital returns intake. |
| **Calicut Officer** | `calicut@jsm.local` | `Jsm@2026` | Calicut Depot (`WH-CLT-01`) | North Kerala consignment fulfillment, batch verification, sterile inspection. |

---

## 10. Future Roadmap & FastAPI Backend Integration

When transitioning from the mock layer to the production FastAPI backend:
1. **API Client (`src/api/client.ts`)**: Base URL defaults to `VITE_API_BASE_URL` (e.g. `http://api.jsm.local:8000/api/v1`).
2. **Authentication**: `auth.api.ts` will exchange user credentials for standard OAuth2 JWT Bearer tokens; `auth-store.ts` already handles Bearer header attachment and 401 session expiry.
3. **Domain Contracts**: All TypeScript models in `src/types/index.ts` and `src/api/mock/*.ts` match planned SQLAlchemy tables and Pydantic schemas.
4. **Tally Connector Service**: A lightweight background daemon written in Python will listen on port 9000 to serialize queued sales/receipt vouchers to TallyPrime XML.

---

## 11. Maintenance Policy & Changelog

### Continuous Documentation Policy
> [!IMPORTANT]
> **Mandatory Rule for All Developers and AI Agents**:  
> Whenever any feature, bugfix, refactoring, dependency, or architectural change is introduced to this repository, **`context.md` must be updated in the same turn or commit**.  
> - If routes, modules, or permissions change, update Section 3, 4, or 6.  
> - If data schemas, APIs, or environment variables change, update Section 7 or 10.  
> - Log the change in the Changelog table below with date, summary, and affected files.

### Changelog

| Date | Version / Milestone | Summary of Changes | Affected Modules / Files |
| :--- | :--- | :--- | :--- |
| **2026-12-01** | **Render Preview Allowed Hosts Fix** | Removed invalid trailing `/` from `preview.allowedHosts` in `vite.config.ts` and allowed `"jsm-inventory-consignment-management.onrender.com"` and `".onrender.com"` so Render `vite preview` hosting accepts requests without host blocking. | `vite.config.ts`, `context.md` |
| **2026-11-29** | **DCMS Transformation & Full Stack Alignment (React Router, Zustand, ZXing)** | Transformed application into a tablet-first Delivery Challan Management System (DCMS) while preserving existing consignment/inventory/Tally modules. Implemented the 3 remaining stack items: migrated routing from TanStack Router/Start to `react-router-dom` (`src/app/routes/app-routes.tsx`, `index.html`, `src/main.tsx`), added Zustand stores (`useAuthStore`, `useUIStore`, `useDCWorkflowStore`, `useOfflineSyncStore`), and built Bluetooth HID + `@zxing/browser` / `@zxing/library` camera barcode scanning with GS1 DataMatrix/GS1-128 parsing. Added Dashboard DC KPIs, guided 4-step Create DC workflow (Info, Scan/Search, Validation, Idempotent Generation), DC History & Details, Failed DC safe-retry recovery, Product Search, Delivery Personnel master, and Offline Sync Center. Documented FastAPI contracts in `docs/BACKEND_API_CONTRACTS.md`. | `index.html`, `vite.config.ts`, `package.json`, `src/main.tsx`, `src/app/*`, `src/modules/*`, `src/shared/*`, `src/infrastructure/*`, `src/api/dcms.api.ts`, `src/api/mock/dcms.ts`, `src/components/layout/*`, `src/test/*`, `docs/BACKEND_API_CONTRACTS.md`, `context.md` |
| **2026-11-10** | **Zero Hardcoded Business Data & 100% API-Driven UI** | Enforced universal Zero Hardcoded Business Data standard across all 35 routes. Centralized all domain interfaces in `src/types/index.ts`. Refactored all UI components to consume exclusively through `src/api/*.api.ts` React Query hooks, eliminating 100% of direct mock imports (`grep -rn "from [\"'].*mock" src/features/ src/components/ src/routes/` returns 0). Decoupled business seed records into external database fixture `database/seeds/jsm_initial_seed.json` outside the frontend project. Neutralized mock layer into generic, isolated adapters ready for drop-in FastAPI backend integration without touching UI components. | `src/types/index.ts`, `src/api/*`, `src/features/*`, `src/components/*`, `database/seeds/*`, `context.md` |
| **2026-11-10** | **Dynamic Godown Location Queries** | Connected Dashboard and User Management screens directly to `getStockLocations()` and `getStockOverview()` React Query hooks, ensuring all godown cards, status badges, unit counts, and assignment selectors render dynamically from the database/API without hardcoded UI lists. | `src/routes/_authenticated/dashboard.tsx`, `src/components/access-management/users-page.tsx`, `src/api/mock/inventory.ts`, `context.md` |
| **2026-11-10** | **Comprehensive Frontend Audit & Kerala Operations** | Implemented Phase 1 Kerala-only 4-godown rollout (`WH-TVM-01`, `WH-TVM-02`, `WH-EKM-01`, `WH-CLT-01`), BLR/HYD exclusion, Super Admin exclusive user & role provisioning, multi-company and product category scoping (`Trauma`, `TTK`, `S&A`), stock transfer approvals with mandatory rejection reason, DC mandatory Patient Name & MRN/GRN with barcode scanning simulation, multi-stage returns with godown receipt and sterile pack inspection, and operational dashboard widgets. | `src/api/*`, `src/features/*`, `src/components/*`, `src/routes/*`, `context.md` |
| **2026-11-10** | **Cash Collection Module Removal** | Completely removed field cash collection module, routes (`/cash-collection`), forms, approval categories, and reports per business requirement that all financial transactions remain strictly in TallyPrime. | `src/routes/_authenticated/cash-collection.tsx`, `src/features/cash-collection/*`, `src/api/cash-collection.api.ts`, `src/components/layout/*`, `context.md` |
| **2026-11-10** | **Docs & Policy Enforcement** | Established continuous documentation rule in `AGENTS.md` and added Maintenance Policy & Changelog in `context.md`. | `AGENTS.md`, `context.md` |
| **2026-11-10** | **Comprehensive Context Guide** | Authored initial comprehensive `context.md` covering domain architecture, all 17 modules, 36 routes, surgery consignment workflows, RBAC matrix, and development guides. | `context.md` |
| **2026-11-09** | **UI Styling & Brand Favicon** | Removed white card background behind logo on login hero banner; replaced `+` cross icon with official `jsm-logo.png` in `/favicon.svg`, `/favicon.png`, and `/favicon.ico`. | `src/routes/index.tsx`, `src/routes/__root.tsx`, `public/*` |
| **2026-11-09** | **Vite React Fast Refresh Fix** | Added `@vitejs/plugin-react` (`viteReact()`) and React dependency deduplication to resolve `/@react-refresh` dev mode runtime requirement. | `vite.config.ts` |
| **2026-11-09** | **Third-Party Telemetry Decoupling** | Eradicated all external vendor directories (`.lovable/`), error reporting telemetry (`lovable-error-reporting.ts`), wrapper dependencies (`@lovable.dev/vite-tanstack-config`), and asset proxy links. Saved official JSM brand logo locally. | `.lovable/`, `src/lib/*`, `package.json`, `bun.lock`, `bunfig.toml`, `vite.config.ts` |
| **2026-11-06** | **Initial Platform Build** | Initial delivery of 17 modules, 35 authenticated routes, multi-company hierarchy, Tally integration UI, and Vitest test suite. | `src/*`, `public/*` |



