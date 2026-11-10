import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight, LogOut, Menu, Moon, Search, Sun, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTheme } from "@/lib/theme";
import { getAuthUser, signOutSession, useAuthSession } from "@/lib/auth-store";
import { logout } from "@/api/auth.api";
import { getNotifications } from "@/api/dashboard.api";
import { navItemByPath } from "./navigation";

interface TopbarProps {
  onOpenMobileNav: () => void;
}

export function Topbar({ onOpenMobileNav }: TopbarProps) {
  const { theme, toggleTheme } = useTheme();
  const user = useAuthSession()?.user ?? getAuthUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => getNotifications(),
  });
  const unreadCount = notifications.filter((n) => n.unread).length;

  const crumbs = getBreadcrumbs(pathname);

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logout();
    signOutSession();
    await navigate({ to: "/", replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </button>

      {/* Breadcrumb */}
      <div className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => (
          <span key={crumb} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && (
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
            )}
            <span
              className={
                index === crumbs.length - 1
                  ? "truncate font-semibold text-foreground"
                  : "truncate text-muted-foreground"
              }
            >
              {crumb}
            </span>
          </span>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <div className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            placeholder="Search products, hospitals…"
            className="w-56 bg-background pl-9 lg:w-64"
            aria-label="Search"
          />
        </div>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="size-4.5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex size-2 rounded-full bg-brand-cyan" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id} className="border-b border-border/60 px-4 py-3 last:border-0">
                  <div className="flex items-start gap-2">
                    <span
                      className={
                        n.unread
                          ? "mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                          : "mt-1.5 size-2 shrink-0 rounded-full bg-border"
                      }
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{n.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{n.detail}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground/70">{n.time}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
        </Button>

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-accent"
              aria-label="Account menu"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {user ? user.name.slice(0, 2).toUpperCase() : "??"}
              </span>
              <span className="hidden min-w-0 text-left lg:block">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {user?.name ?? "Signed out"}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user?.roleName ?? ""}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/system/settings" className="cursor-pointer">
                <UserRound className="size-4" aria-hidden /> Account settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer text-destructive focus:text-destructive"
              onSelect={() => void handleSignOut()}
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function getBreadcrumbs(pathname: string): string[] {
  const exact = navItemByPath.get(pathname);
  if (exact) {
    const sectionLabel = findSectionLabel(pathname);
    return sectionLabel ? [sectionLabel, exact.label] : [exact.label];
  }
  const segments = pathname.split("/").filter(Boolean);
  const accumulated = "/" + segments.join("/");
  const item = navItemByPath.get(accumulated);
  if (item) {
    const sectionLabel = findSectionLabel(accumulated);
    return sectionLabel ? [sectionLabel, item.label] : [item.label];
  }
  const prefix = "/" + (segments[0] ?? "");
  const prefixItem = navItemByPath.get(prefix);
  if (prefixItem) return [prefixItem.label];
  return segments.length > 0 ? [decodeURIComponent(segments.at(-1)!)] : ["Dashboard"];
}

function findSectionLabel(path: string): string | undefined {
  for (const section of navSectionsForCrumbs) {
    if (section.items.some((item) => item.to === path)) return section.label;
  }
  return undefined;
}

import { navSections as navSectionsForCrumbs } from "./navigation";
