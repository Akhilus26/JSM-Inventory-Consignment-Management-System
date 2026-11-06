import { Link } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { hasPermission } from "@/lib/auth-store";

interface ModulePlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Module key used for the permission check, e.g. "products". */
  permissionModule?: string;
  stage: number;
}

/**
 * Placeholder screen for modules scheduled in later build stages.
 * Keeps navigation complete without stubbing fake business data.
 */
export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  permissionModule,
  stage,
}: ModulePlaceholderProps) {
  const permitted = !permissionModule || hasPermission(permissionModule, "view");

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
        <Icon className="size-8" aria-hidden />
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>

      {permitted ? (
        <div className="mt-8 rounded-xl border border-border bg-card px-6 py-4 soft-shadow">
          <p className="text-sm font-medium text-foreground">Planned for build stage {stage}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Lists, forms and modals for this module arrive in the next build stages.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-border bg-card px-6 py-4 soft-shadow">
          <p className="text-sm font-medium text-foreground">No access</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Your role does not include permission to view this module.
          </p>
        </div>
      )}

      <Link
        to="/dashboard"
        className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-brand-bright"
      >
        Back to dashboard <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
