import { createFileRoute } from "@tanstack/react-router";
import { TransfersPage } from "@/features/inventory/transfers/transfers-page";

export const Route = createFileRoute("/_authenticated/inventory/transfers")({
  head: () => ({
    meta: [
      { title: "Stock Transfers · JSM Inventory" },
      {
        name: "description",
        content:
          "Transfer surgical inventory between central warehouses and hospital consignment locations.",
      },
      { property: "og:title", content: "Stock Transfers · JSM Inventory" },
      {
        property: "og:description",
        content:
          "Transfer surgical inventory between central warehouses and hospital consignment locations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TransfersPage,
});
