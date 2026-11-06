import { createFileRoute } from "@tanstack/react-router";
import { RolesPage } from "@/components/access-management/roles-page";

export const Route = createFileRoute("/_authenticated/roles")({
  head: () => ({
    meta: [
      { title: "Roles & Permissions · JSM Inventory" },
      {
        name: "description",
        content: "Define roles and the module permissions each staff role receives.",
      },
      { property: "og:title", content: "Roles & Permissions · JSM Inventory" },
      {
        property: "og:description",
        content: "Define roles and the module permissions each staff role receives.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RolesPage,
});
