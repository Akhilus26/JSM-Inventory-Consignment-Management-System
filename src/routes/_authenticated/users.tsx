import { createFileRoute } from "@tanstack/react-router";
import { UsersPage } from "@/components/access-management/users-page";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({
    meta: [
      { title: "Users · JSM Inventory" },
      {
        name: "description",
        content: "Create and manage staff accounts, company assignments and activation status.",
      },
      { property: "og:title", content: "Users · JSM Inventory" },
      {
        property: "og:description",
        content: "Create and manage staff accounts, company assignments and activation status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsersPage,
});
