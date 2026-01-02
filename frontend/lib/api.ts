import { treaty } from "@elysiajs/eden";
import type { App } from "../../src/index";

// Type-safe API client
export const api = treaty<App>(window.location.origin);

// Direct fetch helpers for endpoints not covered by Eden
export interface QueryResult {
  columns: string[];
  types: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
}

export interface DashboardMeta {
  name: string;
  title: string;
  description?: string;
  tags?: string[];
  created?: string;
  modified?: string;
}

export interface Dashboard {
  meta: DashboardMeta;
  spec: object;
}

export async function executeQuery(sql: string): Promise<QueryResult> {
  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sql }),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error?.message || "Query failed");
  }
  return res.json();
}

export async function listTables(): Promise<
  { name: string; type: string; schema: string }[]
> {
  const res = await fetch("/api/tables");
  const data = await res.json();
  return data.tables || [];
}

export async function listDashboards(): Promise<DashboardMeta[]> {
  const res = await fetch("/api/dashboards");
  const data = await res.json();
  return data.dashboards || [];
}

export async function getDashboard(name: string): Promise<Dashboard | null> {
  const res = await fetch(`/api/dashboards/${encodeURIComponent(name)}`);
  if (!res.ok) return null;
  return res.json();
}

export async function createDashboard(
  name: string,
  title: string,
  spec: object,
  options?: { description?: string; tags?: string[] }
): Promise<{ created: boolean; name: string }> {
  const res = await fetch("/api/dashboards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, title, spec, ...options }),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error?.message || "Failed to create dashboard");
  }
  return res.json();
}

export async function deleteDashboard(
  name: string
): Promise<{ deleted: boolean; name: string }> {
  const res = await fetch(`/api/dashboards/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error?.message || "Failed to delete dashboard");
  }
  return res.json();
}

export async function getHealth(): Promise<{
  status: string;
  version: string;
  uptime: number;
  checks: Record<string, string>;
}> {
  const res = await fetch("/api/health");
  return res.json();
}
