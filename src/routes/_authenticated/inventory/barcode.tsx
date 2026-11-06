import { createFileRoute } from "@tanstack/react-router";
import { BarcodeScanPage } from "@/features/inventory/scanning/barcode-scan-page";

export const Route = createFileRoute("/_authenticated/inventory/barcode")({
  head: () => ({
    meta: [
      { title: "Barcode Scanning · JSM Inventory" },
      {
        name: "description",
        content:
          "Barcode scanning and manual batch selection for surgical implants and disposables.",
      },
      { property: "og:title", content: "Barcode Scanning · JSM Inventory" },
      {
        property: "og:description",
        content:
          "Barcode scanning and manual batch selection for surgical implants and disposables.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BarcodeScanPage,
});
