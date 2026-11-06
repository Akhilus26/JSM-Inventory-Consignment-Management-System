import { createFileRoute } from "@tanstack/react-router";
import { OrganisationHub } from "@/features/organisation/organisation-hub";

export const Route = createFileRoute("/_authenticated/godowns")({
  head: () => ({
    meta: [
      { title: "Godowns & Organisation · JSM Inventory" },
      {
        name: "description",
        content:
          "Configure TallyPrime companies, branches, godowns and hospital consignment shelves.",
      },
      { property: "og:title", content: "Godowns & Organisation · JSM Inventory" },
      {
        property: "og:description",
        content:
          "Configure TallyPrime companies, branches, godowns and hospital consignment shelves.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrganisationHub,
});
