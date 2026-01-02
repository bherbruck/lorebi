import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Play,
  Loader2,
  Download,
  Copy,
  Check,
  Clock,
  Table as TableIcon,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { CodeEditor } from "../components/code-editor";

interface QueryResult {
  columns: string[];
  types: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
}

export function QueryPage() {
  const [sql, setSql] = useState(
    "-- Write your SQL query here\nSELECT 1 + 1 AS result;"
  );
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function runQuery() {
    if (!sql.trim()) {
      toast.error("No query to run");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error?.message || "Query failed");
      } else {
        setResult(data);
      }
    } catch (err) {
      setError("Failed to execute query");
    } finally {
      setLoading(false);
    }
  }

  function copyResults() {
    if (!result) return;

    const header = result.columns.join("\t");
    const rows = result.rows.map((row) => row.join("\t")).join("\n");
    const text = `${header}\n${rows}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied to clipboard");
  }

  function downloadCSV() {
    if (!result) return;

    const header = result.columns.join(",");
    const rows = result.rows
      .map((row) =>
        row
          .map((val) => {
            if (val === null) return "";
            const str = String(val);
            return str.includes(",") || str.includes('"')
              ? `"${str.replace(/"/g, '""')}"`
              : str;
          })
          .join(",")
      )
      .join("\n");

    const csv = `${header}\n${rows}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "query-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="h-full flex flex-col bg-[#0a0a0d]">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0f0f12] border-b border-[#1f1f24]">
        <Terminal className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">SQL Query</span>
        <div className="flex-1" />
        <span className="text-xs text-muted-foreground">Ctrl+Enter to run</span>
        <Button
          onClick={runQuery}
          disabled={loading}
          size="sm"
          className="h-7 text-xs"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5 mr-1.5" />
          )}
          Run
        </Button>
      </div>

      {/* Split view */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Editor */}
        <div className="flex-1 min-h-[200px] md:min-h-0 border-b md:border-b-0 md:border-r border-[#1f1f24]">
          <CodeEditor
            value={sql}
            onChange={setSql}
            language="sql"
            onRun={runQuery}
          />
        </div>

        {/* Results */}
        <div className="flex-1 min-h-[200px] md:min-h-0 flex flex-col overflow-hidden bg-[#0a0a0d]">
          {/* Results header */}
          {result && (
            <div className="flex items-center gap-3 px-3 py-1.5 bg-[#0f0f12] border-b border-[#1f1f24]">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3 w-3" />
                {result.executionTime}ms
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <TableIcon className="h-3 w-3" />
                {result.rowCount} rows
              </span>
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                onClick={copyResults}
                className="h-6 text-xs px-2"
              >
                {copied ? (
                  <Check className="h-3 w-3 mr-1" />
                ) : (
                  <Copy className="h-3 w-3 mr-1" />
                )}
                Copy
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={downloadCSV}
                className="h-6 text-xs px-2"
              >
                <Download className="h-3 w-3 mr-1" />
                CSV
              </Button>
            </div>
          )}

          {/* Results content */}
          <div className="flex-1 overflow-auto">
            {error ? (
              <div className="p-4">
                <Card className="border-destructive/50 bg-destructive/5">
                  <CardContent className="py-4">
                    <pre className="text-sm text-destructive font-mono whitespace-pre-wrap">
                      {error}
                    </pre>
                  </CardContent>
                </Card>
              </div>
            ) : result ? (
              <div className="overflow-auto h-full">
                <table className="w-full text-sm font-mono">
                  <thead className="sticky top-0 bg-[#0f0f12] border-b border-[#1f1f24]">
                    <tr>
                      {result.columns.map((col, i) => (
                        <th
                          key={i}
                          className="text-left px-4 py-2 font-medium text-muted-foreground"
                        >
                          <div>{col}</div>
                          <div className="text-[10px] font-normal opacity-50">
                            {result.types[i]}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, i) => (
                      <tr
                        key={i}
                        className="border-b border-[#1f1f24]/50 hover:bg-[#1a1a1f]"
                      >
                        {row.map((val, j) => (
                          <td key={j} className="px-4 py-1.5">
                            {val === null ? (
                              <span className="text-muted-foreground/50 italic">
                                NULL
                              </span>
                            ) : (
                              String(val)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center">
                  <TableIcon className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p className="text-sm">Run a query to see results</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#0f0f12] border-t border-[#1f1f24] text-[11px] text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>SQL</span>
          <span>{sql.split("\n").length} lines</span>
        </div>
        <div className="flex items-center gap-4">
          {result && <span>{result.columns.length} columns</span>}
        </div>
      </div>
    </div>
  );
}
