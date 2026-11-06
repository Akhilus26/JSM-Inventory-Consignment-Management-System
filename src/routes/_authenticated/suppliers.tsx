import { createFileRoute } from "@tanstack/react-router";
import { SuppliersPage } from "@/features/masters/suppliers/suppliers-page";

export const Route = createFileRoute("/_authenticated/suppliers")({
  head: () => ({
    meta: [
      { title: "Suppliers · JSM Inventory" },
      {
        name: "description",
        content: "Manage surgical suppliers, manufacturer contacts and Tally ledgers.",
      },
      { property: "og:title", content: "Suppliers · JSM Inventory" },
      {
        property: "og:description",
        content: "Manage surgical suppliers, manufacturer contacts and Tally ledgers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SuppliersPage,
});
