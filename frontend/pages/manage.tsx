import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, LayoutDashboard, ArrowRight, AlertCircle } from "lucide-react";

interface ManagePageProps {
  onNavigate: (path: string) => void;
}

interface Stats {
  datasources: number;
  dashboards: number;
}

export function ManagePage({ onNavigate }: ManagePageProps) {
  const [stats, setStats] = useState<Stats>({ datasources: 0, dashboards: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [datasourcesRes, dashboardsRes] = await Promise.all([
          fetch("/api/datasources"),
          fetch("/api/dashboards"),
        ]);
        const datasourcesData = await datasourcesRes.json();
        const dashboardsData = await dashboardsRes.json();
        setStats({
          datasources: datasourcesData.datasources?.length || 0,
          dashboards: dashboardsData.dashboards?.length || 0,
        });
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Manage</h1>
        <p className="text-muted-foreground mt-2">
          Configure data sources and manage dashboards.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="group hover:border-primary/50 transition-colors cursor-pointer" onClick={() => onNavigate("/manage/datasources")}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                  <Database className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">Data Sources</CardTitle>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              {loading ? (
                <span className="text-muted-foreground">Loading...</span>
              ) : stats.datasources === 0 ? (
                <span className="flex items-center gap-2 text-amber-500">
                  <AlertCircle className="h-4 w-4" />
                  No datasources configured
                </span>
              ) : (
                <span>{stats.datasources} datasource{stats.datasources !== 1 ? "s" : ""} configured</span>
              )}
            </CardDescription>
            <p className="text-sm text-muted-foreground mt-2">
              SQL pipelines with docs, data files, and multi-step ETL.
            </p>
          </CardContent>
        </Card>

        <Card className="group hover:border-primary/50 transition-colors cursor-pointer" onClick={() => onNavigate("/manage/dashboards")}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-accent/10">
                  <LayoutDashboard className="h-5 w-5 text-accent" />
                </div>
                <CardTitle className="text-lg">Dashboards</CardTitle>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              {loading ? (
                <span className="text-muted-foreground">Loading...</span>
              ) : (
                <span>{stats.dashboards} dashboard{stats.dashboards !== 1 ? "s" : ""}</span>
              )}
            </CardDescription>
            <p className="text-sm text-muted-foreground mt-2">
              Create and edit visualizations and reports.
            </p>
          </CardContent>
        </Card>
      </div>

      {stats.datasources === 0 && !loading && (
        <Card className="mt-8 border-amber-500/30 bg-amber-500/5">
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <AlertCircle className="h-6 w-6 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-amber-500">Get started by adding a datasource</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Before you can ask questions or create dashboards, you need to create at least one datasource.
                </p>
                <Button
                  className="mt-4"
                  onClick={() => onNavigate("/manage/datasources/new")}
                >
                  Add your first datasource
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
