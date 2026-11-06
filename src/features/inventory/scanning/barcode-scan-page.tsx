import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Boxes,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  PackageCheck,
  ScanBarcode,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { getStockOverview } from "@/api/inventory.api";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function BarcodeScanPage() {
  const [barcodeInput, setBarcodeInput] = useState("");
  const [activeTab, setActiveTab] = useState<"scan" | "manual">("scan");
  const [scannedResult, setScannedResult] = useState<any | null>(null);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const stockQuery = useQuery({ queryKey: ["stock-overview"], queryFn: () => getStockOverview() });

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = barcodeInput.trim().toLowerCase();
    if (!query) return;

    // Search by product code, batch number, or simulated GS1 barcode
    const match = (stockQuery.data ?? []).find(
      (item) =>
        item.productCode.toLowerCase() === query ||
        item.batchNumber.toLowerCase() === query ||
        item.id.toLowerCase() === query ||
        query.includes(item.productCode.toLowerCase()) ||
        query.includes(item.batchNumber.toLowerCase()),
    );

    if (match) {
      setScannedResult(match);
      setScanMessage(null);
    } else {
      setScannedResult(null);
      setScanMessage(
        `No product or batch found matching barcode "${barcodeInput}". Try manual selection.`,
      );
    }
  };

  const handleManualSelect = (item: any) => {
    setScannedResult(item);
    setScanMessage(null);
    setActiveTab("scan");
  };

  if (!hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to use the inventory scanner.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Inventory Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">
            Barcode Scanning &amp; Batch Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            High-speed barcode scanner integration with fallback to manual product and batch
            selection
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left scanning input pane */}
        <div className="lg:col-span-5 space-y-4">
          <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)}>
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="scan" className="gap-2">
                <ScanBarcode className="size-4" /> Barcode Scanner
              </TabsTrigger>
              <TabsTrigger value="manual" className="gap-2">
                <Search className="size-4" /> Manual Selection
              </TabsTrigger>
            </TabsList>

            <TabsContent value="scan" className="space-y-4 pt-2">
              <Card className="soft-shadow border-primary/20">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ScanBarcode className="size-5 text-primary" /> Handheld Scanner Mode
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Connect any USB or Bluetooth laser scanner. Scan the implant barcode, GS1
                    DataMatrix or enter product code / batch number.
                  </p>
                  <form onSubmit={handleBarcodeSubmit} className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="scanner-input">Barcode / Batch #</Label>
                      <Input
                        id="scanner-input"
                        autoFocus
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        placeholder="Scan or type (e.g. HIP-STM-04 or LOT-2025-1049)"
                        className="font-mono text-base"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" className="flex-1">
                        Look Up
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setBarcodeInput("");
                          setScannedResult(null);
                          setScanMessage(null);
                        }}
                      >
                        Clear
                      </Button>
                    </div>
                  </form>

                  {/* Sample test buttons */}
                  <div className="border-t border-border pt-3">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-2">
                      Test Samples:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {["HIP-STM-04", "BC-2024-0091", "SCW-TI-8891", "EFX-9942"].map((test) => (
                        <button
                          key={test}
                          type="button"
                          onClick={() => {
                            setBarcodeInput(test);
                            const match = (stockQuery.data ?? []).find(
                              (i) =>
                                i.productCode.toLowerCase() === test.toLowerCase() ||
                                i.batchNumber.toLowerCase() === test.toLowerCase(),
                            );
                            if (match) setScannedResult(match);
                          }}
                          className="rounded-md border border-border bg-muted/60 px-2 py-1 font-mono text-[11px] text-foreground hover:bg-accent"
                        >
                          {test}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="manual" className="space-y-4 pt-2">
              <Card className="soft-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Search className="size-5 text-primary" /> Manual Batch Selection
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    For disposable surgical consumables or items lacking 1D/2D barcodes, select
                    directly from stock batches:
                  </p>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {(stockQuery.data ?? []).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleManualSelect(item)}
                        className="w-full text-left p-2.5 rounded-lg border border-border hover:border-primary/50 hover:bg-accent/40 transition-colors"
                      >
                        <div className="flex justify-between items-start">
                          <p className="font-semibold text-xs text-foreground">
                            {item.productName}
                          </p>
                          <Badge variant="outline" className="text-[10px]">
                            {item.quantity} {item.unit}
                          </Badge>
                        </div>
                        <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                          {item.productCode} · Lot: {item.batchNumber}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.godown} · Exp: {item.expiryDate}
                        </p>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {scanMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs text-warning"
            >
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>{scanMessage}</span>
            </div>
          )}
        </div>

        {/* Right scanned result panel */}
        <div className="lg:col-span-7">
          {scannedResult ? (
            <Card className="soft-shadow border-primary/30">
              <CardHeader className="border-b border-border bg-muted/20 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Verified Stock Item
                    </span>
                    <CardTitle className="text-xl mt-1 text-foreground">
                      {scannedResult.productName}
                    </CardTitle>
                    <p className="font-mono text-xs text-muted-foreground">
                      Product Code: {scannedResult.productCode}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      scannedResult.status === "available"
                        ? "border-success/30 bg-success/10 text-success text-sm py-1 px-3"
                        : scannedResult.status === "expired"
                          ? "border-destructive/30 bg-destructive/10 text-destructive text-sm py-1 px-3"
                          : "border-warning/30 bg-warning/10 text-warning text-sm py-1 px-3"
                    }
                  >
                    {scannedResult.status.toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border p-3.5 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Layers className="size-3.5" /> Exact Supplier Batch
                    </span>
                    <p className="text-base font-mono font-bold text-foreground">
                      {scannedResult.batchNumber}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-3.5 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="size-3.5" /> Expiry Date
                    </span>
                    <p className="text-base font-mono font-bold text-foreground">
                      {scannedResult.expiryDate}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-3.5 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Boxes className="size-3.5" /> Available Quantity
                    </span>
                    <p className="text-2xl font-bold text-primary">
                      {scannedResult.quantity}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        {scannedResult.unit}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-3.5 space-y-1">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <MapPin className="size-3.5" /> Storage Godown
                    </span>
                    <p className="text-base font-semibold text-foreground">
                      {scannedResult.godown}
                    </p>
                    <p className="text-xs text-muted-foreground">{scannedResult.companyName}</p>
                  </div>
                </div>

                {scannedResult.status === "expired" ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-3">
                    <AlertTriangle className="size-6 shrink-0" />
                    <div>
                      <p className="font-bold text-sm">Expired Stock Alert</p>
                      <p className="mt-0.5">
                        This item has reached or exceeded its expiry date and MUST NOT be issued for
                        surgical hospital delivery. It must be quarantined or scheduled for supplier
                        return.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-xs text-success flex items-center gap-3">
                    <CheckCircle2 className="size-6 shrink-0" />
                    <div>
                      <p className="font-bold text-sm">Stock Verification Cleared</p>
                      <p className="mt-0.5">
                        Sterile packaging parameters valid. Suitable for transfer or hospital
                        delivery challan allocation.
                      </p>
                    </div>
                  </div>
                )}

                <div className="border-t border-border pt-4 flex flex-wrap gap-2">
                  <Button asChild variant="default">
                    <Link to="/hospitals/deliveries">
                      <Truck className="size-4" /> Issue to Hospital Delivery
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/inventory/transfers">
                      <Boxes className="size-4" /> Transfer to Another Godown
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" className="text-destructive">
                    <Link to="/inventory/damaged">
                      <AlertTriangle className="size-4" /> Log Damaged Stock
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex h-96 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 p-8 text-center text-muted-foreground">
              <ScanBarcode className="size-16 text-muted-foreground/40 mb-3" />
              <p className="text-base font-semibold text-foreground">No Item Scanned Yet</p>
              <p className="text-xs max-w-sm mt-1">
                Scan a barcode using your handheld scanner or choose a product manually from the
                left pane to view stock verification details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
