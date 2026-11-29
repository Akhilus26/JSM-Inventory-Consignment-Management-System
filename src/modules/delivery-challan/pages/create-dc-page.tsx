import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FilePlus2,
  Loader2,
  Minus,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  generateDeliveryChallan,
  getDeliveryPersonnel,
  saveDCDraft,
  searchProductsWithBatches,
  validateDeliveryChallan,
} from "@/api/dcms.api";
import { getDoctors, getHospitals } from "@/api/masters.api";
import { getCompanies, getStockLocations } from "@/api/organisation.api";
import { BarcodeScannerPanel } from "@/modules/barcode-scanner/components/barcode-scanner-panel";
import { useDCWorkflowStore, type DCCreateStep } from "@/shared/store/dc-workflow-store";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";
import type { ProductSearchItem } from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STEP_LABELS: Array<{ step: DCCreateStep; title: string }> = [
  { step: 1, title: "1. DC Information" },
  { step: 2, title: "2. Add Products" },
  { step: 3, title: "3. Validation" },
  { step: 4, title: "4. Generate DC" },
];

export function CreateDCPage() {
  const queryClient = useQueryClient();
  const {
    step,
    draftId,
    idempotencyKey,
    info,
    items,
    validationResult,
    generatedResult,
    lastSavedAt,
    setStep,
    setInfo,
    addOrIncrementItem,
    updateItemQuantity,
    removeItem,
    setValidationResult,
    setGeneratedResult,
    markDraftSaved,
    resetWorkflow,
  } = useDCWorkflowStore();

  const isOnline = useOfflineSyncStore((s) => s.isOnline);
  const enqueueOfflineItem = useOfflineSyncStore((s) => s.enqueueItem);

  const [productSearch, setProductSearch] = useState("");
  const [step1Error, setStep1Error] = useState<string | null>(null);

  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });
  const personnelQuery = useQuery({
    queryKey: ["delivery-personnel"],
    queryFn: () => getDeliveryPersonnel({ activeOnly: true }),
  });
  const doctorsQuery = useQuery({ queryKey: ["doctors"], queryFn: () => getDoctors() });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });
  const productsSearchQuery = useQuery({
    queryKey: ["products-batches-search", productSearch],
    queryFn: ({ signal }) => searchProductsWithBatches({ search: productSearch }, signal),
  });

  const selectedHospital = useMemo(
    () => hospitalsQuery.data?.find((h) => h.id === info.hospitalId),
    [hospitalsQuery.data, info.hospitalId],
  );
  const selectedDeliveryPerson = useMemo(
    () => personnelQuery.data?.find((d) => d.id === info.deliveryPersonId),
    [personnelQuery.data, info.deliveryPersonId],
  );

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const saveDraftMutation = useMutation({
    mutationFn: () =>
      saveDCDraft({
        idempotencyKey,
        draftId,
        info,
        items,
      }),
    onSuccess: (saved) => {
      markDraftSaved(saved.id);
      queryClient.invalidateQueries({ queryKey: ["dc-history"] });
      queryClient.invalidateQueries({ queryKey: ["dc-dashboard-summary"] });
      toast.success("Delivery Challan draft saved.");
    },
    onError: (err: Error) => {
      if (!isOnline) {
        enqueueOfflineItem({
          idempotencyKey: `draft-${idempotencyKey}`,
          type: "dc-draft",
          summary: `Offline DC Draft (${items.length} products)`,
          payload: { draftId, info, items },
        });
        toast.warning("Offline: DC draft queued locally for synchronization.");
      } else {
        toast.error(err.message);
      }
    },
  });

  const validateMutation = useMutation({
    mutationFn: ({ signal }: { signal?: AbortSignal }) =>
      validateDeliveryChallan({ info, items }, signal),
    onSuccess: (res) => {
      setValidationResult(res);
      setStep(3);
      if (res.valid) {
        toast.success("Validation passed. Ready to generate official Delivery Challan.");
      } else {
        toast.error(`Validation failed with ${res.issues.length} issue(s).`);
      }
    },
    onError: (err: Error) => {
      toast.error(`Validation check error: ${err.message}`);
    },
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      generateDeliveryChallan({
        idempotencyKey,
        draftId,
        info,
        items,
      }),
    onSuccess: (res) => {
      setGeneratedResult(res);
      setStep(4);
      queryClient.invalidateQueries({ queryKey: ["dc-history"] });
      queryClient.invalidateQueries({ queryKey: ["dc-dashboard-summary"] });
      toast.success(`Official DC ${res.dcNumber} generated.`);
    },
    onError: (err: Error) => {
      toast.error(`Generation failed: ${err.message}`);
    },
  });

  const handleAddSearchProduct = (item: ProductSearchItem) => {
    const res = addOrIncrementItem({
      productId: item.productId,
      productCode: item.code,
      productName: item.name,
      category: item.category,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      quantity: 1,
      unit: item.unit,
      availableQuantity: item.availableQuantity,
      barcodeScanned: false,
    });
    toast.success(
      res.action === "incremented"
        ? `Updated ${item.name} quantity to ${res.item.quantity}`
        : `Added ${item.name} (${item.batchNumber})`,
    );
  };

  const handleStep1Continue = () => {
    if (!info.hospitalId) {
      setStep1Error("Please select a Customer / Hospital.");
      return;
    }
    if (!info.deliveryPersonId) {
      setStep1Error("Please select a Delivery Person.");
      return;
    }
    if (!info.dcDate) {
      setStep1Error("Please select a valid DC Date.");
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Delivery Challan Workflow</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Create Delivery Challan</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {step !== 4 && (
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2"
              disabled={saveDraftMutation.isPending}
              onClick={() => saveDraftMutation.mutate()}
            >
              {saveDraftMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Draft
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={() => {
              resetWorkflow();
              toast.info("Started a fresh Delivery Challan.");
            }}
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Tablet-friendly Step Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEP_LABELS.map((s) => {
          const active = step === s.step;
          const completed = step > s.step || (step === 4 && generatedResult !== null);
          return (
            <button
              key={s.step}
              type="button"
              disabled={s.step === 4 && !generatedResult}
              onClick={() => {
                if (s.step === 1 || s.step === 2 || (s.step === 3 && validationResult)) {
                  setStep(s.step);
                }
              }}
              className={`flex min-h-12 items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : completed
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-card text-muted-foreground"
              }`}
            >
              <span className="truncate">{s.title}</span>
              {completed && !active && <CheckCircle2 className="size-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* STEP 1 — DC INFORMATION */}
      {step === 1 && (
        <Card className="soft-shadow">
          <CardHeader>
            <CardTitle className="text-lg">Step 1 — DC Information</CardTitle>
            <p className="text-xs text-muted-foreground">
              Select the hospital, delivery person, and date from backend master data.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="dc-hospital">Customer / Hospital *</Label>
                <Select
                  value={info.hospitalId}
                  onValueChange={(val) => {
                    const hosp = hospitalsQuery.data?.find((h) => h.id === val);
                    setInfo({
                      hospitalId: val,
                      ...(hosp?.companyId ? { companyId: hosp.companyId } : {}),
                    });
                  }}
                >
                  <SelectTrigger id="dc-hospital" className="h-11">
                    <SelectValue placeholder="Select hospital" />
                  </SelectTrigger>
                  <SelectContent>
                    {(hospitalsQuery.data ?? []).map((h) => (
                      <SelectItem key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dc-delivery-person">Delivery Person *</Label>
                <Select
                  value={info.deliveryPersonId}
                  onValueChange={(val) => {
                    const dp = personnelQuery.data?.find((d) => d.id === val);
                    setInfo({
                      deliveryPersonId: val,
                      ...(dp?.assignedGodownId ? { godownId: dp.assignedGodownId } : {}),
                    });
                  }}
                >
                  <SelectTrigger id="dc-delivery-person" className="h-11">
                    <SelectValue placeholder="Select delivery person" />
                  </SelectTrigger>
                  <SelectContent>
                    {(personnelQuery.data ?? []).map((dp) => (
                      <SelectItem key={dp.id} value={dp.id}>
                        {dp.name} ({dp.employeeCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dc-date">DC Date *</Label>
                <Input
                  id="dc-date"
                  type="date"
                  className="h-11"
                  value={info.dcDate}
                  onChange={(e) => setInfo({ dcDate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dc-ref">Reference Number (optional)</Label>
                <Input
                  id="dc-ref"
                  className="h-11"
                  placeholder="OT Requisition / Hospital PO / Case Ref"
                  value={info.referenceNumber ?? ""}
                  onChange={(e) => setInfo({ referenceNumber: e.target.value })}
                />
              </div>
            </div>

            {/* Optional Consignment & OT Traceability Fields */}
            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Consignment &amp; Traceability Details (Optional)
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Company Entity</Label>
                  <Select
                    value={info.companyId ?? ""}
                    onValueChange={(val) => setInfo({ companyId: val })}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Auto from hospital" />
                    </SelectTrigger>
                    <SelectContent>
                      {(companiesQuery.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Source Godown</Label>
                  <Select
                    value={info.godownId ?? ""}
                    onValueChange={(val) => setInfo({ godownId: val })}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select godown" />
                    </SelectTrigger>
                    <SelectContent>
                      {(locationsQuery.data ?? []).map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Operating Doctor</Label>
                  <Select
                    value={info.doctorId ?? ""}
                    onValueChange={(val) => setInfo({ doctorId: val })}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Optional surgeon" />
                    </SelectTrigger>
                    <SelectContent>
                      {(doctorsQuery.data ?? []).map((doc) => (
                        <SelectItem key={doc.id} value={doc.id}>
                          {doc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dc-patient">Patient Name</Label>
                  <Input
                    id="dc-patient"
                    className="h-11"
                    placeholder="Non-clinical patient identifier"
                    value={info.patientName ?? ""}
                    onChange={(e) => setInfo({ patientName: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dc-mrn">Hospital MRN / GRN Ref</Label>
                  <Input
                    id="dc-mrn"
                    className="h-11"
                    placeholder="MRN-XXXX"
                    value={info.hospitalReferenceNumber ?? ""}
                    onChange={(e) => setInfo({ hospitalReferenceNumber: e.target.value })}
                  />
                </div>

                <div className="space-y-2 md:col-span-1">
                  <Label htmlFor="dc-notes">Dispatch Notes</Label>
                  <Textarea
                    id="dc-notes"
                    rows={1}
                    placeholder="Standby sizing notes…"
                    value={info.notes ?? ""}
                    onChange={(e) => setInfo({ notes: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {step1Error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertTriangle className="size-4 shrink-0" />
                <span>{step1Error}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="button" onClick={handleStep1Continue} className="h-12 gap-2 px-6">
                Continue to Add Products <ArrowRight className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2 — ADD PRODUCTS (Barcode Scan + Manual Product Search + Cart) */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <BarcodeScannerPanel
              autoAddToDC
              title="Scan Product Barcode"
              onProductResolved={(product, meta) => {
                const res = addOrIncrementItem(
                  {
                    productId: product.productId,
                    productCode: product.code,
                    productName: product.name,
                    category: product.category,
                    batchNumber: product.batchNumber,
                    expiryDate: product.expiryDate,
                    quantity: 1,
                    unit: product.unit,
                    availableQuantity: product.availableQuantity,
                    barcodeScanned: true,
                    gs1Raw: meta.rawBarcode,
                    serialNumber: meta.serialNumber,
                  },
                  meta.incrementRule,
                );
                toast.success(
                  res.action === "incremented"
                    ? `${product.name} qty incremented to ${res.item.quantity}`
                    : `Added ${product.name}`,
                );
              }}
            />

            {/* Manual Product Search */}
            <Card className="soft-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Search className="size-4 text-primary" /> Manual Product Search
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search by product name, SKU code, or batch number…"
                  className="h-11"
                />
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {(productsSearchQuery.data ?? []).map((item) => (
                    <div
                      key={item.batchId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {item.code} · Batch: {item.batchNumber} · Exp: {item.expiryDate}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Stock: {item.availableQuantity} {item.unit} · {item.godownName}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        className="h-10 shrink-0 gap-1 px-4"
                        onClick={() => handleAddSearchProduct(item)}
                      >
                        <Plus className="size-4" /> Add
                      </Button>
                    </div>
                  ))}
                  {productsSearchQuery.data?.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      No available non-expired batches match your search.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Pane: Current DC Item List */}
          <div className="space-y-4 lg:col-span-6">
            <Card className="soft-shadow">
              <CardHeader className="border-b border-border pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      DC Line Items ({items.length} products · {totalQuantity} total qty)
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {selectedHospital?.name ?? "Hospital"} ·{" "}
                      {selectedDeliveryPerson?.name ?? "Delivery Person"} · {info.dcDate}
                    </p>
                  </div>
                  {lastSavedAt && (
                    <Badge variant="outline" className="text-[11px]">
                      Draft saved
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-4">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    Scan a barcode or search products on the left to add items to this Delivery
                    Challan.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={`${item.productId}-${item.batchNumber}`}
                        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.productName}
                            </p>
                            {item.barcodeScanned && (
                              <Badge
                                variant="outline"
                                className="border-primary/30 bg-primary/5 text-[10px] text-primary"
                              >
                                Scanned
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            Batch: {item.batchNumber} · Exp: {item.expiryDate}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Available: {item.availableQuantity} {item.unit}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-10"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            onClick={() =>
                              updateItemQuantity(item.productId, item.batchNumber, item.quantity - 1)
                            }
                          >
                            <Minus className="size-4" />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              updateItemQuantity(
                                item.productId,
                                item.batchNumber,
                                Number(e.target.value) || 1,
                              )
                            }
                            className="h-10 w-16 text-center font-bold"
                            aria-label={`Quantity for ${item.productName}`}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-10"
                            aria-label={`Increase quantity for ${item.productName}`}
                            onClick={() =>
                              updateItemQuantity(item.productId, item.batchNumber, item.quantity + 1)
                            }
                          >
                            <Plus className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-10 text-destructive"
                            aria-label={`Remove ${item.productName}`}
                            onClick={() => removeItem(item.productId, item.batchNumber)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="size-4" /> Back to DC Info
                  </Button>
                  <Button
                    type="button"
                    className="h-12 gap-2 px-6"
                    disabled={validateMutation.isPending || !isOnline}
                    onClick={() => validateMutation.mutate({})}
                  >
                    {validateMutation.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Validating…
                      </>
                    ) : !isOnline ? (
                      <>
                        <WifiOff className="size-4" /> Online Required to Validate
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="size-4" /> Validate DC
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* STEP 3 — DC VALIDATION & CONFIRMATION */}
      {step === 3 && (
        <Card className="soft-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {validationResult?.valid ? (
                <>
                  <CheckCircle2 className="size-5 text-success" /> Step 3 — Validation Passed &amp;
                  Confirm Generation
                </>
              ) : (
                <>
                  <AlertTriangle className="size-5 text-destructive" /> Step 3 — Validation Failed
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {validationResult && !validationResult.valid ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4">
                  <p className="text-sm font-bold text-destructive">Validation Failed</p>
                  <ul className="mt-2 space-y-2 text-sm text-destructive">
                    {validationResult.issues.map((issue, idx) => (
                      <li key={`${issue.field}-${idx}`} className="flex items-center justify-between gap-3">
                        <span>• {issue.message}</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setStep(issue.step)}
                        >
                          Fix in Step {issue.step}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="h-11" onClick={() => setStep(2)}>
                    <ArrowLeft className="size-4" /> Back to Products
                  </Button>
                  <Button
                    type="button"
                    className="h-11"
                    disabled={validateMutation.isPending}
                    onClick={() => validateMutation.mutate({})}
                  >
                    Re-run Validation
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-xl border border-border p-3.5">
                    <p className="text-xs text-muted-foreground">Hospital</p>
                    <p className="mt-1 font-semibold">{selectedHospital?.name ?? info.hospitalId}</p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <p className="text-xs text-muted-foreground">Delivery Person</p>
                    <p className="mt-1 font-semibold">
                      {selectedDeliveryPerson?.name ?? info.deliveryPersonId}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <p className="text-xs text-muted-foreground">DC Date</p>
                    <p className="mt-1 font-mono font-semibold">{info.dcDate}</p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <p className="text-xs text-muted-foreground">Product Count</p>
                    <p className="mt-1 text-xl font-bold">{items.length}</p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <p className="text-xs text-muted-foreground">Total Quantity</p>
                    <p className="mt-1 text-xl font-bold text-primary">{totalQuantity}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
                  Idempotency Key: <span className="font-mono">{idempotencyKey}</span> · Official DC
                  number will be assigned exclusively by the backend / TallyPrime middleware upon
                  submission.
                </div>

                {generateMutation.isPending && (
                  <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm font-medium text-primary">
                    <Loader2 className="size-5 animate-spin" />
                    Processing Delivery Challan &amp; staging TallyPrime synchronization… Do not
                    refresh or resubmit.
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11"
                    disabled={generateMutation.isPending}
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="size-4" /> Edit Items
                  </Button>
                  <Button
                    type="button"
                    className="h-12 gap-2 px-6 text-base"
                    disabled={generateMutation.isPending || !isOnline}
                    onClick={() => generateMutation.mutate()}
                  >
                    {generateMutation.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Generating Official DC…
                      </>
                    ) : (
                      <>
                        <FileCheck2 className="size-5" /> Confirm &amp; Generate DC
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* STEP 4 — OFFICIAL DC GENERATED */}
      {step === 4 && generatedResult && (
        <Card className="soft-shadow border-success/40">
          <CardContent className="space-y-6 p-8 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="size-9" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-success">
                Official Delivery Challan Generated
              </p>
              <h2 className="mt-2 font-mono text-3xl font-extrabold text-foreground">
                {generatedResult.dcNumber}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">{generatedResult.message}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                Request ID: {generatedResult.requestId} · Tally Status:{" "}
                {generatedResult.tallyStatus.toUpperCase()}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button asChild className="h-12 gap-2 px-6">
                <Link to={`/challans/${generatedResult.challan.id}`}>View DC Details</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 gap-2 px-6"
                onClick={() => resetWorkflow()}
              >
                <FilePlus2 className="size-4" /> Create Another DC
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
