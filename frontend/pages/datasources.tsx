import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Database,
  Plus,
  ArrowLeft,
  Trash2,
  Play,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  FileCode,
  BookOpen,
  MoreVertical,
  RefreshCw,
  FolderOpen,
  File,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface DatasourcesPageProps {
  onNavigate: (path: string) => void;
}

interface SqlStep {
  filename: string;
  name: string;
  order: number;
}

interface DocFile {
  filename: string;
}

interface Datasource {
  name: string;
  docs: DocFile[];
  steps: SqlStep[];
  dataFiles: string[];
  lastRun: string | null;
  lastError: string | null;
}

export function DatasourcesPage({ onNavigate }: DatasourcesPageProps) {
  const [datasources, setDatasources] = useState<Datasource[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [runningSource, setRunningSource] = useState<string | null>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  async function fetchDatasources() {
    try {
      const res = await fetch("/api/datasources");
      const data = await res.json();
      setDatasources(data.datasources || []);
    } catch (error) {
      console.error("Failed to fetch datasources:", error);
      toast.error("Failed to load datasources");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDatasources();
  }, []);

  async function handleDelete(name: string) {
    try {
      const res = await fetch(`/api/datasources/${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success(`Deleted datasource "${name}"`);
        fetchDatasources();
      } else {
        const data = await res.json();
        toast.error(data.error?.message || "Failed to delete datasource");
      }
    } catch (error) {
      toast.error("Failed to delete datasource");
    }
    setDeleteTarget(null);
  }

  async function handleRun(name: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    setRunningSource(name);
    try {
      const res = await fetch(`/api/datasources/${encodeURIComponent(name)}/run`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || "Failed to run datasource");
      } else {
        toast.success(`Datasource "${name}" executed successfully`);
      }
      fetchDatasources();
    } catch (error) {
      toast.error("Failed to run datasource");
    } finally {
      setRunningSource(null);
    }
  }

  async function handleRunAll() {
    for (const ds of datasources) {
      await handleRun(ds.name);
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#0a0a0d]">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-[#0f0f12] border-b border-[#1f1f24]">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={() => onNavigate("/manage")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <Database className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">Data Sources</span>
        <span className="text-xs text-muted-foreground">
          ({datasources.length})
        </span>
        <div className="flex-1" />
        {datasources.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={handleRunAll}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Run All
          </Button>
        )}
        <Button
          size="sm"
          className="h-7 text-xs"
          onClick={() => onNavigate("/manage/datasources/new")}
        >
          <Plus className="h-3.5 w-3.5 mr-1.5" />
          New Datasource
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : datasources.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#1a1a1f] flex items-center justify-center mb-4">
              <FolderOpen className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No datasources</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-sm">
              Create a datasource to set up SQL pipelines with docs, data files,
              and multi-step ETL processes.
            </p>
            <Button onClick={() => onNavigate("/manage/datasources/new")}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Datasource
            </Button>
          </div>
        ) : (
          <div className="grid gap-2">
            {datasources.map((ds) => {
              const hasError = !!ds.lastError;
              const hasRun = !!ds.lastRun;
              const isRunning = runningSource === ds.name;
              const hasDocs = ds.docs.length > 0;

              return (
                <div
                  key={ds.name}
                  onClick={() =>
                    onNavigate(
                      `/manage/datasources/${encodeURIComponent(ds.name)}`
                    )
                  }
                  className="group flex items-center gap-4 px-4 py-3 rounded-lg bg-[#0f0f12] border border-[#1f1f24] hover:border-primary/50 cursor-pointer transition-all"
                >
                  {/* Icon with status indicator */}
                  <div className="relative">
                    <div className="w-10 h-10 rounded-lg bg-[#1a1a1f] flex items-center justify-center">
                      <FolderOpen className="h-5 w-5 text-muted-foreground" />
                    </div>
                    {hasError ? (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-destructive flex items-center justify-center">
                        <AlertCircle className="h-2.5 w-2.5 text-destructive-foreground" />
                      </div>
                    ) : hasRun ? (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 flex items-center justify-center">
                        <CheckCircle className="h-2.5 w-2.5 text-white" />
                      </div>
                    ) : null}
                  </div>

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">
                        {ds.name}
                      </span>
                      {!hasRun && !hasError && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-[#1a1a1f] px-1.5 py-0.5 rounded">
                          <Clock className="h-2.5 w-2.5" />
                          Not run
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <FileCode className="h-3 w-3" />
                        {ds.steps.length} step{ds.steps.length !== 1 ? "s" : ""}
                      </span>
                      <span
                        className={`flex items-center gap-1 ${hasDocs ? "text-primary" : "text-amber-500"}`}
                      >
                        <BookOpen className="h-3 w-3" />
                        {hasDocs ? `${ds.docs.length} doc${ds.docs.length !== 1 ? "s" : ""}` : "No docs"}
                      </span>
                      {ds.dataFiles.length > 0 && (
                        <span className="flex items-center gap-1">
                          <File className="h-3 w-3" />
                          {ds.dataFiles.length} file{ds.dataFiles.length !== 1 ? "s" : ""}
                        </span>
                      )}
                      {hasRun && (
                        <span>
                          Last: {new Date(ds.lastRun!).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => handleRun(ds.name, e)}
                      disabled={isRunning}
                    >
                      {isRunning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate(
                              `/manage/datasources/${encodeURIComponent(ds.name)}`
                            );
                          }}
                        >
                          <FileCode className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRun(ds.name);
                          }}
                          disabled={isRunning}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Run
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(ds.name);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#0f0f12] border-t border-[#1f1f24] text-[11px] text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>{datasources.length} datasources</span>
          <span>
            {datasources.filter((ds) => ds.lastRun && !ds.lastError).length} OK
          </span>
          {datasources.filter((ds) => ds.lastError).length > 0 && (
            <span className="text-destructive">
              {datasources.filter((ds) => ds.lastError).length} errors
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span>{datasources.filter((ds) => ds.docs.length === 0).length} missing docs</span>
        </div>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            deleteButtonRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete datasource "{deleteTarget}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this datasource directory and all its
              files (SQL steps, docs, data files). Any schemas, tables, or views
              created by this datasource will remain in DuckDB.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              ref={deleteButtonRef}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
