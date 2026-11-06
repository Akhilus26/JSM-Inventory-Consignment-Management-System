import { createFileRoute } from "@tanstack/react-router";
import { ReceiptsPage } from "@/features/inventory/receipts/receipts-page";

export const Route = createFileRoute("/_authenticated/inventory/receipts")({
  head: () => ({
    meta: [
      { title: "Stock Receipts · JSM Inventory" },
      {
        name: "description",
        content: "Goods receipt notes, batch inward intake and supplier shipments.",
      },
      { property: "og:title", content: "Stock Receipts · JSM Inventory" },
      {
        property: "og:description",
        content: "Goods receipt notes, batch inward intake and supplier shipments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReceiptsPage,
});
