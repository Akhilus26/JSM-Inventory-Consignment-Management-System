import { createFileRoute } from "@tanstack/react-router";
import { RequisitionsPage } from "@/features/hospital-transactions/requisitions/requisitions-page";

export const Route = createFileRoute("/_authenticated/hospitals/requisitions")({
  head: () => ({
    meta: [
      { title: "Hospital Requisitions · JSM Inventory" },
      {
        name: "description",
        content: "Surgery product requests, consultant surgeons and assorted implant sizes.",
      },
      { property: "og:title", content: "Hospital Requisitions · JSM Inventory" },
      {
        property: "og:description",
        content: "Surgery product requests, consultant surgeons and assorted implant sizes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RequisitionsPage,
});
