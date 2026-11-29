import { useRef, useState } from "react";
import {
  AlertTriangle,
  Bluetooth,
  Camera,
  CheckCircle2,
  Keyboard,
  Loader2,
  ScanBarcode,
  WifiOff,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { lookupBarcode } from "@/api/dcms.api";
import { useOfflineSyncStore } from "@/shared/store/offline-sync-store";
import { useUIStore } from "@/shared/store/ui-store";
import type {
  BarcodeLookupResult,
  BarcodeScannerState,
  ParsedGS1Data,
  ProductSearchItem,
} from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBluetoothScanner } from "../hooks/use-bluetooth-scanner";
import { parseBarcodePayload } from "../services/gs1-parser";
import { CameraScanner } from "./camera-scanner";

interface BarcodeScannerPanelProps {
  onProductResolved?: (
    product: ProductSearchItem,
    meta: { rawBarcode: string; serialNumber?: string | undefined; incrementRule: "increment" | "new-line" },
  ) => void;
  autoAddToDC?: boolean;
  title?: string;
}

const scannerStateMeta: Record<
  BarcodeScannerState,
  { label: string; className: string }
> = {
  ready: { label: "Ready", className: "border-border bg-muted text-foreground" },
  scanning: { label: "Scanning…", className: "border-primary/40 bg-primary/10 text-primary" },
  "product-found": {
    label: "Product Found",
    className: "border-primary/40 bg-primary/10 text-primary",
  },
  "product-added": {
    label: "Product Added",
    className: "border-success/40 bg-success/10 text-success",
  },
  "unknown-barcode": {
    label: "Unknown Barcode",
    className: "border-warning/40 bg-warning/10 text-warning",
  },
  "expired-product": {
    label: "Expired Product",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  "network-error": {
    label: "Network Error",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
};

export function BarcodeScannerPanel({
  onProductResolved,
  autoAddToDC = true,
  title = "Barcode Scanner",
}: BarcodeScannerPanelProps) {
  const [mode, setMode] = useState<"bluetooth" | "camera" | "manual">("bluetooth");
  const [manualInput, setManualInput] = useState("");
  const [scannerState, setScannerState] = useState<BarcodeScannerState>("ready");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<ParsedGS1Data | null>(null);
  const [lastResult, setLastResult] = useState<BarcodeLookupResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isOnline = useOfflineSyncStore((s) => s.isOnline);
  const enqueueOfflineItem = useOfflineSyncStore((s) => s.enqueueItem);
  const bluetoothAutoFocus = useUIStore((s) => s.bluetoothAutoFocus);

  const handleBarcodeProcess = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const parsed = parseBarcodePayload(trimmed);
    setParsedPreview(parsed);
    setScannerState("scanning");
    setStatusMessage(null);

    if (!isOnline) {
      enqueueOfflineItem({
        idempotencyKey: `scan-${trimmed}-${Date.now()}`,
        type: "barcode-scan",
        summary: `Offline scan: ${parsed.batchNumber ?? trimmed}`,
        payload: { raw: trimmed, parsed },
      });
      setScannerState("network-error");
      setStatusMessage(
        `Device is offline. Scan "${trimmed}" was queued locally for synchronization when connectivity returns.`,
      );
      toast.warning("Offline mode: scan saved to local sync queue.");
      return;
    }

    try {
      const lookup = await lookupBarcode(trimmed, controller.signal);
      setLastResult(lookup);

      if (!lookup.found || !lookup.product) {
        setScannerState("unknown-barcode");
        setStatusMessage(lookup.message ?? `Unknown barcode "${trimmed}".`);
        toast.error("Unknown barcode — item not found.");
        return;
      }

      if (lookup.expired) {
        setScannerState("expired-product");
        setStatusMessage(
          lookup.message ??
            `${lookup.product.name} (Batch ${lookup.product.batchNumber}) is expired (${lookup.product.expiryDate}) and blocked from DC allocation.`,
        );
        toast.error("Expired product blocked.");
        return;
      }

      if (autoAddToDC && onProductResolved) {
        onProductResolved(lookup.product, {
          rawBarcode: trimmed,
          serialNumber: lookup.serialNumber,
          incrementRule: lookup.incrementRule,
        });
        setScannerState("product-added");
        setStatusMessage(
          `Added ${lookup.product.name} · Batch ${lookup.product.batchNumber} (Exp: ${lookup.product.expiryDate})`,
        );
      } else {
        setScannerState("product-found");
        setStatusMessage(
          `Verified ${lookup.product.name} · Batch ${lookup.product.batchNumber} (${lookup.product.availableQuantity} ${lookup.product.unit} available)`,
        );
      }
      setManualInput("");
    } catch (err) {
      if (err instanceof Error && err.message === "Request cancelled") return;
      setScannerState("network-error");
      const msg = err instanceof Error ? err.message : "Network error while verifying barcode.";
      setStatusMessage(msg);
      toast.error(msg);
    }
  };

  useBluetoothScanner({
    enabled: mode === "bluetooth",
    onScan: (code) => {
      setManualInput(code);
      void handleBarcodeProcess(code);
    },
  });

  const badgeMeta = scannerStateMeta[scannerState];

  return (
    <Card className="soft-shadow border-primary/20">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base flex items-center gap-2">
          <ScanBarcode className="size-5 text-primary" />
          {title}
        </CardTitle>
        <Badge variant="outline" className={badgeMeta.className}>
          {scannerState === "scanning" && <Loader2 className="mr-1 size-3 animate-spin" />}
          {badgeMeta.label}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as "bluetooth" | "camera" | "manual")}
        >
          <TabsList className="grid w-full grid-cols-3 h-11">
            <TabsTrigger value="bluetooth" className="gap-1.5 text-xs sm:text-sm">
              <Bluetooth className="size-4" /> Bluetooth
            </TabsTrigger>
            <TabsTrigger value="camera" className="gap-1.5 text-xs sm:text-sm">
              <Camera className="size-4" /> Camera (ZXing)
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-1.5 text-xs sm:text-sm">
              <Keyboard className="size-4" /> Manual
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bluetooth" className="space-y-3 pt-2">
            <p className="text-xs text-muted-foreground">
              Pair your tablet Bluetooth barcode scanner in HID keyboard mode. Scans are captured
              automatically and sent to the backend for GS1 / batch validation.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleBarcodeProcess(manualInput);
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <Input
                ref={inputRef}
                data-scanner-input="true"
                autoFocus={bluetoothAutoFocus}
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Scan barcode with Bluetooth scanner or press Enter…"
                className="h-11 font-mono text-sm flex-1"
              />
              <Button type="submit" className="h-11 px-5" disabled={scannerState === "scanning"}>
                Scan / Lookup
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="camera" className="pt-2">
            <CameraScanner
              active={mode === "camera"}
              onDetected={(code) => {
                void handleBarcodeProcess(code);
              }}
            />
          </TabsContent>

          <TabsContent value="manual" className="space-y-3 pt-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleBarcodeProcess(manualInput);
              }}
              className="space-y-2"
            >
              <Label htmlFor="manual-barcode-input">Barcode / GS1 String / Batch #</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="manual-barcode-input"
                  data-scanner-input="true"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. (01)0890HIPSTM04(17)280630(10)LOT-2025-1049"
                  className="h-11 font-mono text-sm flex-1"
                />
                <Button type="submit" className="h-11 px-5" disabled={scannerState === "scanning"}>
                  Verify &amp; Add
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>

        {/* Quick test barcodes in dev/mock mode */}
        {import.meta.env["VITE_USE_MOCK_API"] !== "false" && (
          <div className="border-t border-border pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Quick Sample Barcodes (Valid, GS1, Expired, Unknown):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "HIP-STM-04 (Valid)", code: "(01)089000HIPSTM04(17)280630(10)LOT-2025-1049" },
                { label: "SCW-TI-8891 (Valid)", code: "SCW-TI-8891" },
                { label: "SCW-TI-7730 (Expired)", code: "SCW-TI-7730" },
                { label: "UNKNOWN-999", code: "UNKNOWN-999" },
              ].map((sample) => (
                <button
                  key={sample.code}
                  type="button"
                  onClick={() => {
                    setManualInput(sample.code);
                    void handleBarcodeProcess(sample.code);
                  }}
                  className="min-h-8 rounded-md border border-border bg-muted/60 px-2.5 py-1 font-mono text-[11px] text-foreground hover:bg-accent"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Parsed GS1 preview & status feedback */}
        {statusMessage && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
              scannerState === "product-added" || scannerState === "product-found"
                ? "border-success/30 bg-success/10 text-success"
                : scannerState === "unknown-barcode"
                  ? "border-warning/40 bg-warning/10 text-warning"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {scannerState === "product-added" || scannerState === "product-found" ? (
              <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            ) : scannerState === "unknown-barcode" ? (
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            ) : scannerState === "network-error" && !isOnline ? (
              <WifiOff className="size-4 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="size-4 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">{statusMessage}</p>
              {parsedPreview && parsedPreview.format !== "plain" && (
                <p className="font-mono text-[11px] opacity-85">
                  GS1 Parsed → GTIN: {parsedPreview.gtin ?? "—"} · Batch:{" "}
                  {parsedPreview.batchNumber ?? "—"} · Exp: {parsedPreview.expiryDate ?? "—"}
                  {parsedPreview.serialNumber ? ` · S/N: ${parsedPreview.serialNumber}` : ""}
                </p>
              )}
              {lastResult?.product && scannerState === "product-found" && onProductResolved && (
                <Button
                  type="button"
                  size="sm"
                  className="mt-2 h-9"
                  onClick={() => {
                    if (!lastResult.product) return;
                    onProductResolved(lastResult.product, {
                      rawBarcode: parsedPreview?.raw ?? "",
                      serialNumber: lastResult.serialNumber,
                      incrementRule: lastResult.incrementRule,
                    });
                    setScannerState("product-added");
                  }}
                >
                  Add to Delivery Challan
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
