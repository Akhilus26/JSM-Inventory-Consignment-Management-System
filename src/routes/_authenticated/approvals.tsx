import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsPage } from "@/features/approvals/approvals-page";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals · JSM Inventory" },
      {
        name: "description",
        content: "Operational authorization for orders, returns, write-offs and cash collections.",
      },
      { property: "og:title", content: "Approvals · JSM Inventory" },
      {
        property: "og:description",
        content: "Operational authorization for orders, returns, write-offs and cash collections.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ApprovalsPage,
});

