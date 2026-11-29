import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getAppRole, hasPermission, useAuthSession } from "@/infrastructure/auth/auth-store";
import { JsmLogo } from "@/components/common/logo";
import { navSections, type NavSection } from "./navigation";
import type { AppRole } from "@/shared/types/dcms";

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}

function isItemActive(pathname: string, to: string) {
  if (to === "/tally") return pathname === "/tally" || pathname.startsWith("/tally/");
  if (to === "/challans") {
    return (
      pathname === "/challans" ||
      (pathname.startsWith("/challans/") &&
        !pathname.startsWith("/challans/create") &&
        !pathname.startsWith("/challans/drafts") &&
        !pathname.startsWith("/challans/generated") &&
        !pathname.startsWith("/challans/failed"))
    );
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppSidebar({ collapsed, onToggleCollapsed, onNavigate }: AppSidebarProps) {
  const { pathname } = useLocation();
  const session = useAuthSession();
  const appRole = getAppRole(session?.user ?? null);

  const initialOpen = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const section of navSections) {
      map.set(
        section.label,
        section.label === "Delivery Challans" ||
          section.items.some((item) => isItemActive(pathname, item.to)),
      );
    }
    return map;
  }, [pathname]);

  const visibleSections = navSections
    .map((section) => filterSection(section, appRole))
    .filter((section): section is NavSection => section !== null);

  return (
    <div className="flex h-full flex-col bg-card">
      {/* Logo header */}
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
        {collapsed ? (
          <Link
            to="/dashboard"
            onClick={onNavigate}
            className="flex size-10 items-center justify-center rounded-xl bg-accent"
          >
            <span className="text-sm font-extrabold text-primary">JS</span>
          </Link>
        ) : (
          <Link
            to="/dashboard"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-xl px-1 py-1"
          >
            <JsmLogo className="h-9 w-auto" />
          </Link>
        )}
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="ml-auto flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {visibleSections.map((section, sectionIndex) => (
          <SidebarSection
            key={section.label}
            section={section}
            collapsed={collapsed}
            pathname={pathname}
            defaultOpen={initialOpen.get(section.label) ?? false}
            first={sectionIndex === 0}
            {...(onNavigate ? { onNavigate } : {})}
          />
        ))}
      </nav>

      <div className="shrink-0 border-t border-border px-3 py-3">
        <p className="truncate text-center text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {collapsed ? "DCMS" : `JSM DCMS · ${appRole.replace("_", " ")}`}
        </p>
      </div>
    </div>
  );
}

function filterSection(section: NavSection, appRole: AppRole): NavSection | null {
  const items = section.items.filter((item) => {
    const permOk = !item.permission || hasPermissionByString(item.permission);
    const roleOk = !item.roles || item.roles.includes(appRole);
    return permOk && roleOk;
  });
  if (items.length === 0) return null;
  return { label: section.label, items };
}

function hasPermissionByString(permission: string) {
  const [module, action] = permission.split(":");
  return module ? hasPermission(module, action ?? "view") : false;
}

function SidebarSection({
  section,
  collapsed,
  pathname,
  defaultOpen,
  first,
  onNavigate,
}: {
  section: NavSection;
  collapsed: boolean;
  pathname: string;
  defaultOpen: boolean;
  first: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (collapsed) {
    return (
      <div className={first ? "" : "mt-5 border-t border-border pt-3"}>
        <div className="space-y-1">
          {section.items.map((item) => (
            <RailLink
              key={item.to}
              to={item.to}
              label={item.label}
              icon={item.icon}
              active={isItemActive(pathname, item.to)}
              {...(onNavigate ? { onNavigate } : {})}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} className={first ? "" : "mt-5"}>
      <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-lg px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground">
        {section.label}
        <ChevronDown
          className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-1 space-y-1">
          {section.items.map((item) => (
            <SidebarLink
              key={item.to}
              to={item.to}
              label={item.label}
              icon={item.icon}
              active={isItemActive(pathname, item.to)}
              {...(onNavigate ? { onNavigate } : {})}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function SidebarLink({
  to,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "flex min-h-10 items-center gap-3 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground soft-shadow"
          : "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function RailLink({
  to,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      title={label}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground soft-shadow"
          : "flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      }
    >
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{label}</span>
    </Link>
  );
}
