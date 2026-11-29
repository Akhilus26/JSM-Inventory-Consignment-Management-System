# DCMS Backend API Integration Contracts

This document lists every FastAPI / Middleware endpoint expected by the Delivery Challan Management System (DCMS) frontend.
Set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL=https://<your-middleware-host>/api/v1` in production builds.

> **Security Rule**: The tablet frontend communicates **only** with the backend middleware. Never expose TallyPrime port `9000` directly to the frontend.

---

## 1. Authentication & Session
| Method | Endpoint | Purpose | Request / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Authenticate user | `{ email, password }` -> `{ token, refreshToken?, expiresAt?, user }` |
| `POST` | `/auth/refresh` | Refresh expired JWT | `{ refreshToken }` -> `{ token, refreshToken?, expiresAt? }` |
| `POST` | `/auth/logout` | Revoke active session | Bearer token header |

## 2. Dashboard
| Method | Endpoint | Purpose | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/dc-summary` | DC KPI counts & recent DCs | `DCDashboardSummary` (`todaysDcCount`, `pendingDcCount`, `generatedDcCount`, `failedRequestCount`, `recentChallans`, `activeGodownsCount`) |

## 3. Products, Batches & Barcode Lookup
| Method | Endpoint | Purpose | Request / Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/products/batches-search` | Search active non-expired batches | Query: `search`, `category`, `includeExpired` -> `ProductSearchItem[]` |
| `POST` | `/barcode/lookup` | Resolve GS1 / 1D / 2D barcode | `{ raw, parsed }` -> `BarcodeLookupResult` (`found`, `expired`, `product`, `incrementRule`) |

## 4. Delivery Challan Workflow
| Method | Endpoint | Purpose | Request / Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/delivery-challans/validate` | Server-side pre-generation validation | `{ info, items }` -> `DCValidationResponse` (`valid`, `issues[]`) |
| `POST` | `/delivery-challans/drafts` | Save or update DC draft | `DCGenerationRequest` -> `DeliveryChallanRecord` |
| `POST` | `/delivery-challans/generate` | Idempotent DC creation & Tally staging | Header `Idempotency-Key`, Body `DCGenerationRequest` -> `DCGenerationResponse` (returns official `dcNumber`) |
| `GET` | `/delivery-challans` | Paginated DC history | Query: `search`, `status`, `dateFrom`, `dateTo`, `createdById`, `deliveryPersonId`, `page`, `pageSize` |
| `GET` | `/delivery-challans/:id` | Single DC details & capabilities | `DeliveryChallanRecord` |
| `POST` | `/delivery-challans/:id/mark-delivered` | Mark DC delivered by driver | `{ deliveredBy? }` -> `DeliveryChallanRecord` |
| `POST` | `/delivery-challans/:id/confirm-delivery` | Record hospital acknowledgement | `{ acknowledgedBy, signatureDataUrl?, notes? }` -> `DeliveryChallanRecord` |

## 5. Failed DC Recovery (Safe Retry)
| Method | Endpoint | Purpose | Response / Guarantee |
| :--- | :--- | :--- | :--- |
| `GET` | `/delivery-challans/failed` | List failed DC generation requests | `FailedDCRequest[]` |
| `GET` | `/delivery-challans/failed/:requestId/status` | Re-check TallyPrime posting status | `FailedDCRequest` |
| `POST` | `/delivery-challans/failed/:requestId/verify-and-retry` | Verify Tally state before retry/reconcile | `{ outcome: "retried" | "already-posted-reconciled" | "blocked-unsafe", message, dcNumber? }` |

## 6. Master Data & Offline Sync
| Method | Endpoint | Purpose | Request / Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/delivery-personnel` | List delivery personnel | Query: `search`, `activeOnly` -> `DeliveryPerson[]` |
| `POST` | `/delivery-personnel` | Create delivery person | `Omit<DeliveryPerson, "id">` |
| `PATCH` | `/delivery-personnel/:id` | Update delivery person | `Partial<DeliveryPerson>` |
| `POST` | `/sync/batch` | Ordered idempotent offline sync | `{ items: OfflineQueueItem[] }` -> `{ syncedIds: string[], failed: Array<{ queueId: string, error: string }> }` |
