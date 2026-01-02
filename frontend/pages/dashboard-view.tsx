import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Clock,
  Tag,
  RefreshCw,
  AlertCircle,
  Code,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Play,
} from "lucide-react";
import { getDashboard, executeQuery, type Dashboard, type QueryResult } from "@/lib/api";
import { toast } from "sonner";

interface DashboardViewPageProps {
  name: string;
  onNavigate: (path: string) => void;
}

interface MosaicSpec {
  meta?: {
    title?: string;
    description?: string;
  };
  data?: Record<string, string>;
  plot?: any[];
  vconcat?: any[];
  hconcat?: any[];
}

export function DashboardViewPage({ name, onNavigate }: DashboardViewPageProps) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [queryResults, setQueryResults] = useState<Record<string, QueryResult>>({});
  const [queryLoading, setQueryLoading] = useState<Record<string, boolean>>({});
  const [expandedQueries, setExpandedQueries] = useState<Set<string>>(new Set());
  const [showSpec, setShowSpec] = useState(false);

  const loadDashboard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboard(name);
      if (!data) {
        setError("Dashboard not found");
      } else {
        setDashboard(data);
        await executeSpecQueries(data.spec as MosaicSpec);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  const executeSpecQueries = async (spec: MosaicSpec) => {
    if (!spec.data) return;

    const queryNames = Object.keys(spec.data);
    setExpandedQueries(new Set(queryNames));

    for (const [queryName, sql] of Object.entries(spec.data)) {
      setQueryLoading((prev) => ({ ...prev, [queryName]: true }));
      try {
        const result = await executeQuery(sql);
        setQueryResults((prev) => ({ ...prev, [queryName]: result }));
      } catch (err: any) {
        toast.error(`Query "${queryName}" failed: ${err.message}`);
      } finally {
        setQueryLoading((prev) => ({ ...prev, [queryName]: false }));
      }
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [name]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleString();
  };

  const toggleQueryExpanded = (queryName: string) => {
    setExpandedQueries((prev) => {
      const next = new Set(prev);
      if (next.has(queryName)) {
        next.delete(queryName);
      } else {
        next.add(queryName);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-96" />
            </div>
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16">
        <Card className="border-border/50 bg-card/50">
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-6">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="text-xl font-semibold mb-2">{error || "Dashboard not found"}</h3>
            <p className="text-muted-foreground mb-6">
              The dashboard you're looking for doesn't exist or has been deleted.
            </p>
            <Button onClick={() => onNavigate("/dashboards")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboards
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const spec = dashboard.spec as MosaicSpec;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground -ml-2"
              onClick={() => onNavigate("/dashboards")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboards
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">
              {dashboard.meta.title}
            </h1>
            {dashboard.meta.description && (
              <p className="text-muted-foreground max-w-2xl">
                {dashboard.meta.description}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {dashboard.meta.modified && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>Updated {formatDate(dashboard.meta.modified)}</span>
            </div>
          )}
          {dashboard.meta.tags && dashboard.meta.tags.length > 0 && (
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              <div className="flex gap-1">
                {dashboard.meta.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="text-xs bg-muted/50"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <Separator className="bg-border/50" />

        {/* Data Queries */}
        {spec.data && Object.keys(spec.data).length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Data Queries</h2>
            <div className="space-y-4">
              {Object.entries(spec.data).map(([queryName, sql]) => (
                <QueryCard
                  key={queryName}
                  name={queryName}
                  sql={sql}
                  result={queryResults[queryName]}
                  isLoading={queryLoading[queryName]}
                  isExpanded={expandedQueries.has(queryName)}
                  onToggle={() => toggleQueryExpanded(queryName)}
                  onRerun={async () => {
                    setQueryLoading((prev) => ({ ...prev, [queryName]: true }));
                    try {
                      const result = await executeQuery(sql);
                      setQueryResults((prev) => ({ ...prev, [queryName]: result }));
                    } catch (err: any) {
                      toast.error(`Query failed: ${err.message}`);
                    } finally {
                      setQueryLoading((prev) => ({ ...prev, [queryName]: false }));
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Visualization Spec */}
        <div className="space-y-4">
          <button
            onClick={() => setShowSpec(!showSpec)}
            className="flex items-center gap-2 text-xl font-semibold hover:text-primary transition-colors"
          >
            <Code className="h-5 w-5" />
            Specification
            {showSpec ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showSpec && (
            <Card className="border-border/50 bg-card/50 overflow-hidden">
              <div className="p-4">
                <pre className="text-xs font-mono text-muted-foreground overflow-auto max-h-96 scrollbar-thin">
                  {JSON.stringify(spec, null, 2)}
                </pre>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function QueryCard({
  name,
  sql,
  result,
  isLoading,
  isExpanded,
  onToggle,
  onRerun,
}: {
  name: string;
  sql: string;
  result?: QueryResult;
  isLoading: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onRerun: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copySQL = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-border/50 bg-card/50 overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/20 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          <code className="text-sm font-semibold text-primary">{name}</code>
          {result && (
            <span className="text-xs text-muted-foreground">
              {result.rowCount.toLocaleString()} rows &middot; {result.executionTime}ms
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7"
            onClick={(e) => {
              e.stopPropagation();
              onRerun();
            }}
            disabled={isLoading}
          >
            <Play className="h-3 w-3 mr-1" />
            Run
          </Button>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      {isExpanded && (
        <>
          {/* SQL */}
          <div className="px-4 pb-4">
            <div className="relative group">
              <pre className="p-3 rounded-lg bg-muted/30 text-xs font-mono text-muted-foreground overflow-x-auto">
                {sql}
              </pre>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={copySQL}
              >
                {copied ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>

          {/* Results */}
          <div className="border-t border-border/50">
            {isLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : result ? (
              <QueryResultTable result={result} />
            ) : (
              <p className="p-4 text-sm text-muted-foreground italic">
                No data loaded
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function QueryResultTable({ result }: { result: QueryResult }) {
  if (result.rowCount === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground italic">
        Query returned no results
      </p>
    );
  }

  const maxRows = 20;
  const displayRows = result.rows.slice(0, maxRows);

  return (
    <>
      <ScrollArea className="max-h-[250px] scrollbar-thin">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              {result.columns.map((col, i) => (
                <TableHead
                  key={i}
                  className="whitespace-nowrap font-mono text-xs h-9 bg-muted/10"
                >
                  {col}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayRows.map((row, i) => (
              <TableRow key={i} className="border-border/20 hover:bg-muted/10">
                {row.map((cell, j) => (
                  <TableCell
                    key={j}
                    className="whitespace-nowrap font-mono text-xs py-2"
                  >
                    {cell === null ? (
                      <span className="text-muted-foreground/50 italic">null</span>
                    ) : typeof cell === "object" ? (
                      JSON.stringify(cell)
                    ) : (
                      String(cell)
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
      {result.rowCount > maxRows && (
        <div className="text-xs text-muted-foreground text-center py-2 border-t border-border/30 bg-muted/10">
          Showing {maxRows} of {result.rowCount.toLocaleString()} rows
        </div>
      )}
    </>
  );
}
