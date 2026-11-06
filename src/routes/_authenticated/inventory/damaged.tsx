import { createFileRoute } from "@tanstack/react-router";
import { DamagedStockPage } from "@/features/inventory/damaged/damaged-stock-page";

export const Route = createFileRoute("/_authenticated/inventory/damaged")({
  head: () => ({
    meta: [
      { title: "Damaged Stock · JSM Inventory" },
      {
        name: "description",
        content: "Track packaging-damaged items, broken seals and write-off quarantines.",
      },
      { property: "og:title", content: "Damaged Stock · JSM Inventory" },
      {
        property: "og:description",
        content: "Track packaging-damaged items, broken seals and write-off quarantines.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DamagedStockPage,
});
