import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Save,
  Play,
  Loader2,
  CheckCircle,
  AlertCircle,
  Database,
  FileCode,
  BookOpen,
  Clock,
  Terminal,
  X,
  Plus,
  Trash2,
  File,
  FolderOpen,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { CodeEditor } from "../components/code-editor";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DatasourceEditPageProps {
  name?: string;
  onNavigate: (path: string) => void;
}

interface SqlStep {
  filename: string;
  name: string;
  sql: string;
  order: number;
}

interface DocFile {
  filename: string;
  content: string;
}

interface StepResult {
  filename: string;
  success: boolean;
  error?: string;
  logs: string[];
  duration: number;
}

interface Datasource {
  name: string;
  docs: DocFile[];
  steps: SqlStep[];
  dataFiles: string[];
  lastRun: string | null;
  lastError: string | null;
}

type SelectedFile =
  | { type: "doc"; filename: string }
  | { type: "sql"; filename: string }
  | null;

export function DatasourceEditPage({ name, onNavigate }: DatasourceEditPageProps) {
  const isNew = !name;
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [runningStep, setRunningStep] = useState<string | null>(null);
  const [datasourceName, setDatasourceName] = useState("");
  const [docs, setDocs] = useState<DocFile[]>([]);
  const [steps, setSteps] = useState<SqlStep[]>([]);
  const [dataFiles, setDataFiles] = useState<string[]>([]);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<SelectedFile>(null);
  const [expandedSections, setExpandedSections] = useState({
    docs: true,
    sql: true,
    data: true,
  });
  const [outputOpen, setOutputOpen] = useState(false);
  const [stepResults, setStepResults] = useState<StepResult[]>([]);
  const outputRef = useRef<HTMLDivElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const [pendingChanges, setPendingChanges] = useState<Map<string, string>>(new Map());
  const [deleteTarget, setDeleteTarget] = useState<{ type: "doc" | "sql"; filename: string } | null>(null);
  const [newFileDialog, setNewFileDialog] = useState<{ type: "doc" | "sql" } | null>(null);
  const [newFileName, setNewFileName] = useState("");

  // localStorage keys for this datasource
  const storageKey = name ? `lorebi:datasource:${name}` : null;

  // Load persisted state from localStorage
  useEffect(() => {
    if (!storageKey) return;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        if (data.pendingChanges) {
          setPendingChanges(new Map(Object.entries(data.pendingChanges)));
        }
        if (data.selectedFile) {
          setSelectedFile(data.selectedFile);
        }
        if (data.expandedSections) {
          setExpandedSections(data.expandedSections);
        }
      }
    } catch (e) {
      // Ignore parse errors
    }
  }, [storageKey]);

  // Save state to localStorage when it changes
  useEffect(() => {
    if (!storageKey || loading) return;
    const data = {
      pendingChanges: Object.fromEntries(pendingChanges),
      selectedFile,
      expandedSections,
    };
    localStorage.setItem(storageKey, JSON.stringify(data));
  }, [storageKey, pendingChanges, selectedFile, expandedSections, loading]);

  // Ref to hold the save function for keyboard shortcut
  const saveFileRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!isNew && name) {
      fetch(`/api/datasources/${encodeURIComponent(name)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.error) {
            toast.error(data.error.message);
            onNavigate("/manage/datasources");
            return;
          }
          setDatasourceName(data.name);
          setDocs(data.docs || []);
          setSteps(data.steps || []);
          setDataFiles(data.dataFiles || []);
          setLastRun(data.lastRun);
          setLastError(data.lastError);
          // Auto-select first SQL step if available
          if (data.steps?.length > 0) {
            setSelectedFile({ type: "sql", filename: data.steps[0].filename });
          } else if (data.docs?.length > 0) {
            setSelectedFile({ type: "doc", filename: data.docs[0].filename });
          }
        })
        .catch(() => {
          toast.error("Failed to load datasource");
          onNavigate("/manage/datasources");
        })
        .finally(() => setLoading(false));
    }
  }, [name, isNew, onNavigate]);

  // Auto-scroll output to bottom
  useEffect(() => {
    if (outputRef.current && outputOpen) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [stepResults, outputOpen]);

  function getSelectedContent(): string {
    if (!selectedFile) return "";
    const key = `${selectedFile.type}:${selectedFile.filename}`;
    if (pendingChanges.has(key)) {
      return pendingChanges.get(key)!;
    }
    if (selectedFile.type === "doc") {
      return docs.find((d) => d.filename === selectedFile.filename)?.content || "";
    } else {
      return steps.find((s) => s.filename === selectedFile.filename)?.sql || "";
    }
  }

  function handleContentChange(value: string) {
    if (!selectedFile) return;
    const key = `${selectedFile.type}:${selectedFile.filename}`;
    setPendingChanges((prev) => new Map(prev).set(key, value));
  }

  async function handleCreate() {
    if (!datasourceName.trim()) {
      toast.error("Name is required");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/datasources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: datasourceName }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || "Failed to create datasource");
        return;
      }

      toast.success("Datasource created");
      onNavigate(`/manage/datasources/${encodeURIComponent(datasourceName)}`);
    } catch (error) {
      toast.error("Failed to create datasource");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveFile() {
    if (!selectedFile || !name) return;

    const key = `${selectedFile.type}:${selectedFile.filename}`;
    const content = pendingChanges.get(key);
    if (content === undefined) return; // No changes

    setSaving(true);
    try {
      const endpoint =
        selectedFile.type === "doc"
          ? `/api/datasources/${encodeURIComponent(name)}/docs/${encodeURIComponent(selectedFile.filename)}`
          : `/api/datasources/${encodeURIComponent(name)}/sql/${encodeURIComponent(selectedFile.filename)}`;

      const body =
        selectedFile.type === "doc"
          ? { content }
          : { sql: content };

      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || "Failed to save file");
        return;
      }

      // Update local state
      if (selectedFile.type === "doc") {
        setDocs((prev) =>
          prev.map((d) =>
            d.filename === selectedFile.filename ? { ...d, content } : d
          )
        );
      } else {
        setSteps((prev) =>
          prev.map((s) =>
            s.filename === selectedFile.filename ? { ...s, sql: content } : s
          )
        );
      }

      // Clear pending change
      setPendingChanges((prev) => {
        const next = new Map(prev);
        next.delete(key);
        return next;
      });

      toast.success("File saved");
    } catch (error) {
      toast.error("Failed to save file");
    } finally {
      setSaving(false);
    }
  }

  // Update ref and set up Ctrl+S keyboard shortcut
  saveFileRef.current = handleSaveFile;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveFileRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleRunAll() {
    if (!name) return;

    setRunning(true);
    setLastError(null);
    setOutputOpen(true);
    setStepResults([]);

    try {
      const res = await fetch(`/api/datasources/${encodeURIComponent(name)}/run`, {
        method: "POST",
      });

      const data = await res.json();
      setStepResults(data.stepResults || []);

      if (!res.ok) {
        toast.error(data.error?.message || "Failed to run datasource");
        setLastError(data.error?.message || "Unknown error");
      } else {
        toast.success("Datasource executed successfully");
        setLastError(null);
      }
      setLastRun(new Date().toISOString());
    } catch (error) {
      toast.error("Failed to run datasource");
      setLastError("Network error");
    } finally {
      setRunning(false);
    }
  }

  async function handleRunStep(filename: string) {
    if (!name) return;

    // Auto-save pending changes before running
    const key = `sql:${filename}`;
    if (pendingChanges.has(key)) {
      const content = pendingChanges.get(key)!;
      try {
        const saveRes = await fetch(
          `/api/datasources/${encodeURIComponent(name)}/sql/${encodeURIComponent(filename)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql: content }),
          }
        );
        if (!saveRes.ok) {
          toast.error("Failed to save before running");
          return;
        }
        // Update local state and clear pending change
        setSteps((prev) =>
          prev.map((s) => (s.filename === filename ? { ...s, sql: content } : s))
        );
        setPendingChanges((prev) => {
          const next = new Map(prev);
          next.delete(key);
          return next;
        });
      } catch {
        toast.error("Failed to save before running");
        return;
      }
    }

    setRunningStep(filename);
    setOutputOpen(true);

    try {
      const res = await fetch(
        `/api/datasources/${encodeURIComponent(name)}/sql/${encodeURIComponent(filename)}/run`,
        { method: "POST" }
      );

      const data = await res.json();

      // Update step results (replace if exists, add if not)
      setStepResults((prev) => {
        const existing = prev.findIndex((r) => r.filename === filename);
        const result: StepResult = {
          filename,
          success: data.success,
          error: data.error,
          logs: data.logs || [],
          duration: data.duration || 0,
        };
        if (existing >= 0) {
          const next = [...prev];
          next[existing] = result;
          return next;
        }
        return [...prev, result];
      });

      if (!data.success) {
        toast.error(data.error || "Step failed");
      } else {
        toast.success(`Step executed in ${data.duration}ms`);
      }
    } catch (error) {
      toast.error("Failed to run step");
    } finally {
      setRunningStep(null);
    }
  }

  async function handleDeleteFile() {
    if (!deleteTarget || !name) return;

    try {
      const endpoint =
        deleteTarget.type === "doc"
          ? `/api/datasources/${encodeURIComponent(name)}/docs/${encodeURIComponent(deleteTarget.filename)}`
          : `/api/datasources/${encodeURIComponent(name)}/sql/${encodeURIComponent(deleteTarget.filename)}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error?.message || "Failed to delete file");
        return;
      }

      // Update local state
      if (deleteTarget.type === "doc") {
        setDocs((prev) => prev.filter((d) => d.filename !== deleteTarget.filename));
      } else {
        setSteps((prev) => prev.filter((s) => s.filename !== deleteTarget.filename));
      }

      // Clear selection if deleted file was selected
      if (
        selectedFile?.type === deleteTarget.type &&
        selectedFile?.filename === deleteTarget.filename
      ) {
        setSelectedFile(null);
      }

      toast.success("File deleted");
    } catch (error) {
      toast.error("Failed to delete file");
    }
    setDeleteTarget(null);
  }

  async function handleCreateFile() {
    if (!newFileDialog || !name || !newFileName.trim()) return;

    const filename =
      newFileDialog.type === "doc"
        ? newFileName.endsWith(".md") ? newFileName : `${newFileName}.md`
        : newFileName.endsWith(".sql") ? newFileName : `${newFileName}.sql`;

    const endpoint =
      newFileDialog.type === "doc"
        ? `/api/datasources/${encodeURIComponent(name)}/docs/${encodeURIComponent(filename)}`
        : `/api/datasources/${encodeURIComponent(name)}/sql/${encodeURIComponent(filename)}`;

    const body =
      newFileDialog.type === "doc"
        ? { content: `# ${newFileName.replace(/\.md$/, "")}\n\n` }
        : { sql: `-- ${newFileName.replace(/\.sql$/, "")}\n\n` };

    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || "Failed to create file");
        return;
      }

      // Update local state
      if (newFileDialog.type === "doc") {
        setDocs((prev) => [...prev, { filename, content: body.content }].sort((a, b) => a.filename.localeCompare(b.filename)));
      } else {
        const order = steps.length;
        setSteps((prev) =>
          [...prev, { filename, name: newFileName.replace(/\.sql$/, ""), sql: body.sql, order }].sort(
            (a, b) => a.filename.localeCompare(b.filename)
          )
        );
      }

      // Select the new file
      setSelectedFile({ type: newFileDialog.type, filename });

      toast.success("File created");
    } catch (error) {
      toast.error("Failed to create file");
    }

    setNewFileDialog(null);
    setNewFileName("");
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0a0a0d]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // New datasource creation form
  if (isNew) {
    return (
      <div className="h-full flex flex-col bg-[#0a0a0d]">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-[#0f0f12] border-b border-[#1f1f24]">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => onNavigate("/manage/datasources")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <FolderOpen className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">New Datasource</span>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md p-6">
            <h2 className="text-xl font-semibold mb-4">Create Datasource</h2>
            <p className="text-sm text-muted-foreground mb-6">
              A datasource is a folder containing SQL pipelines, documentation,
              and data files.
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Name</label>
                <Input
                  value={datasourceName}
                  onChange={(e) => setDatasourceName(e.target.value)}
                  placeholder="my_datasource"
                  className="bg-[#1a1a1f] border-[#2a2a32]"
                />
                <p className="text-xs text-muted-foreground mt-1.5">
                  This will create a folder at datasources/{datasourceName || "..."}
                </p>
              </div>
              <Button
                className="w-full"
                onClick={handleCreate}
                disabled={saving || !datasourceName.trim()}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Create Datasource
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hasUnsavedChanges = pendingChanges.size > 0;

  return (
    <div className="h-full flex flex-col bg-[#0a0a0d]">
      {/* IDE Header */}
      <div className="flex items-center gap-2 px-2 py-1.5 bg-[#0f0f12] border-b border-[#1f1f24]">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={() => onNavigate("/manage/datasources")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-2 px-2">
          <FolderOpen className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">{datasourceName}</span>
        </div>

        <div className="flex-1" />

        {/* Status indicator */}
        <div className="flex items-center gap-2 px-3 text-xs">
          {lastError ? (
            <span className="flex items-center gap-1.5 text-destructive">
              <AlertCircle className="h-3.5 w-3.5" />
              Error
            </span>
          ) : lastRun ? (
            <span className="flex items-center gap-1.5 text-green-500">
              <CheckCircle className="h-3.5 w-3.5" />
              OK
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Not run
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {selectedFile?.type === "sql" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => handleRunStep(selectedFile.filename)}
              disabled={running || saving || runningStep === selectedFile.filename}
            >
              {runningStep === selectedFile.filename ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 mr-1.5" />
              )}
              Run
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={handleRunAll}
            disabled={running || saving || steps.length === 0 || hasUnsavedChanges}
            title={hasUnsavedChanges ? "Save all files before running" : undefined}
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 mr-1.5" />
            )}
            Run All
          </Button>
          <Button
            size="sm"
            className="h-7 text-xs"
            onClick={handleSaveFile}
            disabled={saving || !hasUnsavedChanges}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 mr-1.5" />
            )}
            Save
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* File Sidebar */}
        <div className="w-56 bg-[#0f0f12] border-r border-[#1f1f24] flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto p-2 text-sm">
            {/* Docs Section */}
            <div className="mb-2">
              <button
                onClick={() => setExpandedSections((s) => ({ ...s, docs: !s.docs }))}
                className="flex items-center gap-1 w-full px-2 py-1 rounded hover:bg-[#1a1a1f] text-muted-foreground"
              >
                {expandedSections.docs ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                <BookOpen className="h-3.5 w-3.5 mr-1" />
                <span className="flex-1 text-left text-xs font-medium">docs/</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setNewFileDialog({ type: "doc" });
                  }}
                  className="p-0.5 rounded hover:bg-[#2a2a32]"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </button>
              {expandedSections.docs && (
                <div className="ml-4 mt-1 space-y-0.5">
                  {docs.map((doc) => {
                    const isSelected =
                      selectedFile?.type === "doc" &&
                      selectedFile.filename === doc.filename;
                    const hasChanges = pendingChanges.has(`doc:${doc.filename}`);
                    return (
                      <div
                        key={doc.filename}
                        className={`group flex items-center gap-1 px-2 py-1 rounded cursor-pointer ${
                          isSelected
                            ? "bg-primary/20 text-primary"
                            : "hover:bg-[#1a1a1f] text-muted-foreground"
                        }`}
                        onClick={() => setSelectedFile({ type: "doc", filename: doc.filename })}
                      >
                        <File className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="flex-1 truncate text-xs">
                          {doc.filename}
                          {hasChanges && <span className="text-amber-500 ml-1">*</span>}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ type: "doc", filename: doc.filename });
                          }}
                          className="p-0.5 rounded hover:bg-destructive/20 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </button>
                      </div>
                    );
                  })}
                  {docs.length === 0 && (
                    <div className="px-2 py-1 text-xs text-muted-foreground/50">No docs</div>
                  )}
                </div>
              )}
            </div>

            {/* SQL Section */}
            <div className="mb-2">
              <button
                onClick={() => setExpandedSections((s) => ({ ...s, sql: !s.sql }))}
                className="flex items-center gap-1 w-full px-2 py-1 rounded hover:bg-[#1a1a1f] text-muted-foreground"
              >
                {expandedSections.sql ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                <FileCode className="h-3.5 w-3.5 mr-1" />
                <span className="flex-1 text-left text-xs font-medium">sql/</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setNewFileDialog({ type: "sql" });
                  }}
                  className="p-0.5 rounded hover:bg-[#2a2a32]"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </button>
              {expandedSections.sql && (
                <div className="ml-4 mt-1 space-y-0.5">
                  {steps.map((step) => {
                    const isSelected =
                      selectedFile?.type === "sql" &&
                      selectedFile.filename === step.filename;
                    const hasChanges = pendingChanges.has(`sql:${step.filename}`);
                    const result = stepResults.find((r) => r.filename === step.filename);
                    const isRunningThis = runningStep === step.filename;
                    return (
                      <div
                        key={step.filename}
                        className={`group flex items-center gap-1 px-2 py-1 rounded cursor-pointer ${
                          isSelected
                            ? "bg-primary/20 text-primary"
                            : "hover:bg-[#1a1a1f] text-muted-foreground"
                        }`}
                        onClick={() => setSelectedFile({ type: "sql", filename: step.filename })}
                      >
                        {result?.success === true && (
                          <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                        )}
                        {result?.success === false && (
                          <AlertCircle className="h-3 w-3 text-destructive flex-shrink-0" />
                        )}
                        {!result && <File className="h-3.5 w-3.5 flex-shrink-0" />}
                        <span className="flex-1 truncate text-xs">
                          {step.filename}
                          {hasChanges && <span className="text-amber-500 ml-1">*</span>}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRunStep(step.filename);
                          }}
                          className="p-0.5 rounded hover:bg-primary/20 opacity-0 group-hover:opacity-100"
                          disabled={isRunningThis}
                        >
                          {isRunningThis ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Play className="h-3 w-3 text-primary" />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ type: "sql", filename: step.filename });
                          }}
                          className="p-0.5 rounded hover:bg-destructive/20 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </button>
                      </div>
                    );
                  })}
                  {steps.length === 0 && (
                    <div className="px-2 py-1 text-xs text-muted-foreground/50">No steps</div>
                  )}
                </div>
              )}
            </div>

            {/* Data Section */}
            <div>
              <button
                onClick={() => setExpandedSections((s) => ({ ...s, data: !s.data }))}
                className="flex items-center gap-1 w-full px-2 py-1 rounded hover:bg-[#1a1a1f] text-muted-foreground"
              >
                {expandedSections.data ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                <Database className="h-3.5 w-3.5 mr-1" />
                <span className="flex-1 text-left text-xs font-medium">data/</span>
              </button>
              {expandedSections.data && (
                <div className="ml-4 mt-1 space-y-0.5">
                  {dataFiles.map((file) => (
                    <div
                      key={file}
                      className="flex items-center gap-1 px-2 py-1 text-muted-foreground/70"
                    >
                      <File className="h-3.5 w-3.5" />
                      <span className="truncate text-xs">{file}</span>
                    </div>
                  ))}
                  {dataFiles.length === 0 && (
                    <div className="px-2 py-1 text-xs text-muted-foreground/50">No files</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedFile ? (
            <>
              {/* Tab Bar */}
              <div className="flex items-center bg-[#0f0f12] border-b border-[#1f1f24] px-2">
                <div className="flex items-center gap-2 px-3 py-2 text-sm bg-[#0a0a0d] border-b-2 border-primary">
                  {selectedFile.type === "sql" ? (
                    <FileCode className="h-4 w-4" />
                  ) : (
                    <BookOpen className="h-4 w-4" />
                  )}
                  {selectedFile.filename}
                  {pendingChanges.has(`${selectedFile.type}:${selectedFile.filename}`) && (
                    <span className="text-amber-500">*</span>
                  )}
                </div>
                <div className="flex-1" />
                <span className="px-4 text-xs text-muted-foreground">
                  {selectedFile.type === "sql" ? "Ctrl+Enter to run step" : "Markdown"}
                </span>
              </div>

              {/* Editor */}
              <div className={`flex-1 overflow-hidden ${outputOpen ? "h-[60%]" : ""}`}>
                <CodeEditor
                  value={getSelectedContent()}
                  onChange={handleContentChange}
                  language={selectedFile.type === "sql" ? "sql" : "markdown"}
                  onRun={
                    selectedFile.type === "sql"
                      ? () => handleRunStep(selectedFile.filename)
                      : undefined
                  }
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm">Select a file to edit</p>
                <p className="text-xs mt-2 opacity-70">
                  Or create a new file using the + buttons in the sidebar
                </p>
              </div>
            </div>
          )}

          {/* Output Panel */}
          {outputOpen && (
            <div className="flex flex-col border-t border-[#1f1f24] bg-[#0a0a0d]">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0f0f12] border-b border-[#1f1f24]">
                <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium">Output</span>
                <div className="flex-1" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => setOutputOpen(false)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
              <div
                ref={outputRef}
                className="h-40 overflow-auto p-3 font-mono text-xs"
              >
                {stepResults.map((result, i) => (
                  <div key={i} className="mb-2">
                    <div
                      className={`font-semibold ${
                        result.success ? "text-green-500" : "text-destructive"
                      }`}
                    >
                      {result.filename} - {result.success ? "Success" : "Failed"} ({result.duration}ms)
                    </div>
                    {result.logs.map((log, j) => (
                      <div
                        key={j}
                        className={`py-0.5 pl-4 ${
                          log.startsWith("✓")
                            ? "text-green-500"
                            : log.startsWith("✗")
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {log}
                      </div>
                    ))}
                  </div>
                ))}
                {stepResults.length === 0 && !running && (
                  <div className="text-muted-foreground">No output yet. Run a step or run all to see results.</div>
                )}
                {running && (
                  <div className="py-0.5 text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Running...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#0f0f12] border-t border-[#1f1f24] text-[11px] text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>{steps.length} steps</span>
          <span>{docs.length} docs</span>
          <span>{dataFiles.length} data files</span>
          {!outputOpen && stepResults.length > 0 && (
            <button
              onClick={() => setOutputOpen(true)}
              className="flex items-center gap-1 hover:text-foreground"
            >
              <Terminal className="h-3 w-3" />
              Show Output
            </button>
          )}
        </div>
        <div className="flex items-center gap-4">
          {hasUnsavedChanges && (
            <span className="text-amber-500">Unsaved changes</span>
          )}
          {lastRun && (
            <span>Last run: {new Date(lastRun).toLocaleString()}</span>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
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
            <AlertDialogTitle>Delete {deleteTarget?.filename}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this file from the datasource.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              ref={deleteButtonRef}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteFile}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* New File Dialog */}
      <Dialog open={!!newFileDialog} onOpenChange={() => setNewFileDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              New {newFileDialog?.type === "doc" ? "Documentation" : "SQL Step"}
            </DialogTitle>
            <DialogDescription>
              {newFileDialog?.type === "doc"
                ? "Add a new markdown documentation file."
                : "Add a new SQL step to the pipeline."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder={newFileDialog?.type === "doc" ? "filename.md" : "01-step-name.sql"}
              className="bg-[#1a1a1f] border-[#2a2a32]"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && newFileName.trim()) {
                  handleCreateFile();
                }
              }}
            />
            <p className="text-xs text-muted-foreground mt-2">
              {newFileDialog?.type === "doc"
                ? "File will be created in docs/"
                : "SQL steps run in alphabetical order. Use numeric prefixes (01-, 02-) to control execution order."}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewFileDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleCreateFile} disabled={!newFileName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
