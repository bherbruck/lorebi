import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import {
  Home,
  MessageSquare,
  LayoutDashboard,
  Sparkles,
  Settings,
  Terminal,
  ChevronLeft,
  ChevronRight,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";
import "./index.css";

import { HomePage } from "./pages/home";
import { AskPage } from "./pages/ask";
import { DashboardsPage } from "./pages/dashboards";
import { DashboardViewPage } from "./pages/dashboard-view";
import { ManagePage } from "./pages/manage";
import { DatasourcesPage } from "./pages/datasources";
import { DatasourceEditPage } from "./pages/datasource-edit";
import { QueryPage } from "./pages/query";

type Route =
  | { page: "home" }
  | { page: "ask" }
  | { page: "query" }
  | { page: "dashboards" }
  | { page: "dashboard"; name: string }
  | { page: "manage" }
  | { page: "datasources" }
  | { page: "datasource-new" }
  | { page: "datasource-edit"; name: string };

function parseRoute(): Route {
  const path = window.location.pathname;
  if (path === "/" || path === "") return { page: "home" };
  if (path === "/ask") return { page: "ask" };
  if (path === "/query") return { page: "query" };
  if (path === "/dashboards") return { page: "dashboards" };
  if (path.startsWith("/dashboards/")) {
    const name = decodeURIComponent(path.slice("/dashboards/".length));
    if (name) return { page: "dashboard", name };
    return { page: "dashboards" };
  }
  if (path === "/manage") return { page: "manage" };
  if (path === "/manage/datasources") return { page: "datasources" };
  if (path === "/manage/datasources/new") return { page: "datasource-new" };
  if (path.startsWith("/manage/datasources/")) {
    const name = decodeURIComponent(path.slice("/manage/datasources/".length));
    if (name && name !== "new") return { page: "datasource-edit", name };
    return { page: "datasources" };
  }
  return { page: "home" };
}

function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

const SIDEBAR_COLLAPSED_KEY = "lorebi:sidebar-collapsed";

export function App() {
  const [route, setRoute] = useState<Route>(parseRoute);
  const [collapsed, setCollapsed] = useState(() => {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return stored === "true";
  });

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

  const navItems = [
    { id: "home", path: "/", icon: Home, label: "Home" },
    { id: "ask", path: "/ask", icon: MessageSquare, label: "Ask" },
    { id: "query", path: "/query", icon: Terminal, label: "Query" },
    { id: "dashboards", path: "/dashboards", icon: LayoutDashboard, label: "Dashboards" },
    { id: "datasources", path: "/manage/datasources", icon: Database, label: "Data Sources" },
    { id: "manage", path: "/manage", icon: Settings, label: "Settings" },
  ];

  const isActive = (id: string) => {
    switch (id) {
      case "home":
        return route.page === "home";
      case "ask":
        return route.page === "ask";
      case "query":
        return route.page === "query";
      case "dashboards":
        return route.page === "dashboards" || route.page === "dashboard";
      case "datasources":
        return route.page === "datasources" || route.page === "datasource-new" || route.page === "datasource-edit";
      case "manage":
        return route.page === "manage";
      default:
        return false;
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col h-full bg-[#0a0a0d] border-r border-border/50 transition-all duration-300 ease-out",
          collapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo */}
        <div className="flex items-center h-14 px-3 border-b border-border/50">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
            }}
            className={cn(
              "flex items-center gap-2.5 group overflow-hidden",
              collapsed && "justify-center"
            )}
          >
            <div className="relative flex-shrink-0">
              <div className="absolute inset-0 bg-primary/20 rounded-lg blur-md group-hover:bg-primary/30 transition-colors" />
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-lg">
                <Sparkles className="h-4 w-4 text-primary-foreground" />
              </div>
            </div>
            <span
              className={cn(
                "text-lg font-semibold tracking-tight whitespace-nowrap transition-all duration-300",
                collapsed ? "opacity-0 w-0" : "opacity-100"
              )}
            >
              Lore<span className="text-primary">BI</span>
            </span>
          </a>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.id);
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center w-full rounded-lg text-sm font-medium transition-all duration-200",
                  collapsed ? "justify-center h-10 px-0" : "gap-3 h-10 px-3",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span
                  className={cn(
                    "whitespace-nowrap transition-all duration-300",
                    collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
                  )}
                >
                  {item.label}
                </span>
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-2 border-t border-border/50">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              "flex items-center w-full h-9 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors",
              collapsed ? "justify-center px-0" : "gap-3 px-3"
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="page-enter h-full">
          {route.page === "home" && <HomePage onNavigate={navigate} />}
          {route.page === "ask" && <AskPage />}
          {route.page === "query" && <QueryPage />}
          {route.page === "dashboards" && <DashboardsPage onNavigate={navigate} />}
          {route.page === "dashboard" && (
            <DashboardViewPage name={route.name} onNavigate={navigate} />
          )}
          {route.page === "manage" && <ManagePage onNavigate={navigate} />}
          {route.page === "datasources" && <DatasourcesPage onNavigate={navigate} />}
          {route.page === "datasource-new" && <DatasourceEditPage onNavigate={navigate} />}
          {route.page === "datasource-edit" && (
            <DatasourceEditPage name={route.name} onNavigate={navigate} />
          )}
        </div>
      </main>

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--card)",
            border: "1px solid var(--border)",
            color: "var(--foreground)",
          },
        }}
      />
    </div>
  );
}

export default App;
