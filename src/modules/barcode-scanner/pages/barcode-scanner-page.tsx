import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Boxes,
  Calendar,
  FilePlus2,
  Layers,
  MapPin,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { hasPermission } from "@/infrastructure/auth/auth-store";
import { useDCWorkflowStore } from "@/shared/store/dc-workflow-store";
import type { ProductSearchItem } from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarcodeScannerPanel } from "../components/barcode-scanner-panel";

export function BarcodeScannerPage() {
  const [selectedProduct, setSelectedProduct] = useState<ProductSearchItem | null>(null);
  const addOrIncrementItem = useDCWorkflowStore((s) => s.addOrIncrementItem);
  const draftItemsCount = useDCWorkflowStore((s) => s.items.length);

  if (!hasPermission("products", "view") && !hasPermission("inventory", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to use the barcode scanner.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Products &amp; Scanning</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">
            Barcode Scanner &amp; Batch Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Bluetooth HID scanner, ZXing tablet camera fallback, and GS1 DataMatrix / GS1-128
            verification.
          </p>
        </div>

        <Button asChild className="h-11 gap-2">
          <Link to="/challans/create">
            <FilePlus2 className="size-4" />
            Active Draft DC ({draftItemsCount} items)
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <BarcodeScannerPanel
            autoAddToDC={false}
            title="Scan Implant or Batch Barcode"
            onProductResolved={(product, meta) => {
              setSelectedProduct(product);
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
                  ? `Incremented ${product.name} qty to ${res.item.quantity}`
                  : `Added ${product.name} to Draft DC`,
              );
            }}
          />
        </div>

        <div className="lg:col-span-6">
          {selectedProduct ? (
            <Card className="soft-shadow border-primary/30">
              <CardHeader className="border-b border-border bg-muted/20 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Verified Implant Batch
                    </span>
                    <CardTitle className="mt-1 text-xl">{selectedProduct.name}</CardTitle>
                    <p className="font-mono text-xs text-muted-foreground">
                      Code: {selectedProduct.code} · {selectedProduct.category}
                    </p>
                  </div>
                  <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                    {selectedProduct.status.toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border p-3.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Layers className="size-3.5" /> Batch Number
                    </span>
                    <p className="mt-1 font-mono text-base font-bold">
                      {selectedProduct.batchNumber}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="size-3.5" /> Expiry Date
                    </span>
                    <p className="mt-1 font-mono text-base font-bold">
                      {selectedProduct.expiryDate}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Boxes className="size-3.5" /> Available Stock
                    </span>
                    <p className="mt-1 text-2xl font-bold text-primary">
                      {selectedProduct.availableQuantity}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        {selectedProduct.unit}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5" /> Godown / Entity
                    </span>
                    <p className="mt-1 text-sm font-semibold">{selectedProduct.godownName}</p>
                    <p className="text-xs text-muted-foreground">{selectedProduct.companyName}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button asChild className="h-11">
                    <Link to="/challans/create">
                      <Truck className="size-4" /> Continue in Create DC
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-11">
                    <Link to="/products/search">Search More Products</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 p-8 text-center text-muted-foreground">
              <p className="text-base font-semibold text-foreground">
                Ready for Tablet Barcode Scan
              </p>
              <p className="mt-1 max-w-sm text-xs">
                Scan with a Bluetooth scanner, open the ZXing camera scanner, or enter a code
                manually to inspect batch sterility and add units to your Delivery Challan.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

