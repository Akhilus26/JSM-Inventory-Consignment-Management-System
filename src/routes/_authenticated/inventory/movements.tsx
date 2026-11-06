import { createFileRoute } from "@tanstack/react-router";
import { MovementsPage } from "@/features/inventory/movements/movements-page";

export const Route = createFileRoute("/_authenticated/inventory/movements")({
  head: () => ({
    meta: [
      { title: "Stock Movements · JSM Inventory" },
      {
        name: "description",
        content: "Audit trail of all receipts, transfers, deliveries, returns and adjustments.",
      },
      { property: "og:title", content: "Stock Movements · JSM Inventory" },
      {
        property: "og:description",
        content: "Audit trail of all receipts, transfers, deliveries, returns and adjustments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MovementsPage,
});
