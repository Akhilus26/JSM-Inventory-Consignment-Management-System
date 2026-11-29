import type { DCStatus } from "@/shared/types/dcms";

export const dcStatusBadge: Record<DCStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "border-border bg-muted text-muted-foreground" },
  processing: { label: "Processing", className: "border-warning/40 bg-warning/10 text-warning" },
  generated: { label: "Generated", className: "border-primary/40 bg-primary/10 text-primary" },
  delivered: { label: "Delivered", className: "border-brand-cyan/40 bg-brand-cyan/10 text-primary" },
  completed: { label: "Completed", className: "border-success/40 bg-success/10 text-success" },
  failed: { label: "Failed", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  cancelled: { label: "Cancelled", className: "border-border bg-muted text-muted-foreground" },
};
