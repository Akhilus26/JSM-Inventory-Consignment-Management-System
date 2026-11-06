import { createFileRoute } from "@tanstack/react-router";
import { ReturnsPage } from "@/features/hospital-transactions/returns/returns-page";

export const Route = createFileRoute("/_authenticated/hospitals/returns")({
  head: () => ({
    meta: [
      { title: "Item Returns · JSM Inventory" },
      {
        name: "description",
        content: "Track unused product returns from hospitals and warehouse restock.",
      },
      { property: "og:title", content: "Item Returns · JSM Inventory" },
      {
        property: "og:description",
        content: "Track unused product returns from hospitals and warehouse restock.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReturnsPage,
});
