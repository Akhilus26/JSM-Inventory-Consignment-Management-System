import { createFileRoute } from "@tanstack/react-router";
import { ExpiredStockPage } from "@/features/inventory/expired/expired-stock-page";

export const Route = createFileRoute("/_authenticated/inventory/expired")({
  head: () => ({
    meta: [
      { title: "Expired Stock · JSM Inventory" },
      {
        name: "description",
        content: "Track expired lots and ensure non-issuable products are barred from deliveries.",
      },
      { property: "og:title", content: "Expired Stock · JSM Inventory" },
      {
        property: "og:description",
        content: "Track expired lots and ensure non-issuable products are barred from deliveries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExpiredStockPage,
});
