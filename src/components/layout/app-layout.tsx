import { useEffect, useState, type ReactNode } from "react";
import { Outlet } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AppSidebar } from "./app-sidebar";
import { Topbar } from "./topbar";

const COLLAPSE_KEY = "jsm.sidebar.collapsed";

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      // Storage unavailable — default expanded.
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, prev ? "0" : "1");
      } catch {
        // Ignore storage failures.
      }
      return !prev;
    });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={
          collapsed
            ? "sticky top-0 hidden h-screen shrink-0 border-r border-border transition-[width] duration-200 lg:block lg:w-[76px]"
            : "sticky top-0 hidden h-screen w-72 shrink-0 border-r border-border transition-[width] duration-200 lg:block"
        }
      >
        <AppSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-border p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <AppSidebar collapsed={false} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export type AppLayoutType = (props: { children?: ReactNode }) => ReturnType<typeof AppLayout>;
