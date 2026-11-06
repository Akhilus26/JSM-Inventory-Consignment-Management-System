import { createFileRoute } from "@tanstack/react-router";
import { ProductsPage } from "@/features/masters/products/products-page";

export const Route = createFileRoute("/_authenticated/products")({
  head: () => ({
    meta: [
      { title: "Products · JSM Inventory" },
      {
        name: "description",
        content: "Maintain surgical product catalogue with codes, categories and company mappings.",
      },
      { property: "og:title", content: "Products · JSM Inventory" },
      {
        property: "og:description",
        content: "Maintain surgical product catalogue with codes, categories and company mappings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductsPage,
});
