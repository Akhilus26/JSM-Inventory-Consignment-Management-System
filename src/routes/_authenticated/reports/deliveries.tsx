import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesReportsPage } from "@/features/reports/deliveries-reports-page";

export const Route = createFileRoute("/_authenticated/reports/deliveries")({
  head: () => ({
    meta: [
      { title: "Delivery Reports · JSM Inventory" },
      {
        name: "description",
        content: "Dispatched vs returned vs consumed items and consignment balances.",
      },
      { property: "og:title", content: "Delivery Reports · JSM Inventory" },
      {
        property: "og:description",
        content: "Dispatched vs returned vs consumed items and consignment balances.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeliveriesReportsPage,
});
