import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Send,
  User,
  Sparkles,
  Loader2,
  Table2,
  AlertCircle,
  ChevronRight,
  Copy,
  Check,
  Terminal,
} from "lucide-react";
import { executeQuery, listTables, type QueryResult } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  queryResult?: QueryResult;
  error?: string;
  timestamp: Date;
}

export function AskPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tables, setTables] = useState<{ name: string; type: string }[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listTables()
      .then(setTables)
      .catch(console.error);

    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) {
      setInput(q);
      window.history.replaceState({}, "", "/ask");
    }

    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const query = input.trim();
      const isSql =
        /^(SELECT|WITH|SHOW|DESCRIBE|PRAGMA)\s/i.test(query) ||
        query.toLowerCase().includes("from ");

      if (isSql) {
        const result = await executeQuery(query);
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Found **${result.rowCount.toLocaleString()}** rows in **${result.executionTime}ms**`,
          queryResult: result,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        const availableTables = tables.map((t) => t.name).join(", ");
        const helpMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I can help you query your data! Try writing SQL directly, or explore the tables in the sidebar.

**Available tables:** ${availableTables || "None found"}

**Example queries:**
- \`SELECT * FROM table_name LIMIT 10\`
- \`DESCRIBE table_name\`
- \`SHOW TABLES\``,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, helpMessage]);
      }
    } catch (error: any) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Query execution failed",
        error: error.message,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleQuickQuery = (sql: string) => {
    setInput(sql);
    inputRef.current?.focus();
  };

  return (
    <div className="h-full flex">
      {/* Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-border/50 bg-card/30 transition-all duration-300 ${
          sidebarCollapsed ? "w-12" : "w-64"
        }`}
      >
        <div className="p-3 border-b border-border/50 flex items-center justify-between">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 text-sm font-medium">
              <Table2 className="h-4 w-4 text-primary" />
              Tables
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            <ChevronRight
              className={`h-4 w-4 transition-transform ${
                sidebarCollapsed ? "" : "rotate-180"
              }`}
            />
          </Button>
        </div>

        {!sidebarCollapsed && (
          <ScrollArea className="flex-1 scrollbar-thin">
            <div className="p-2 space-y-0.5">
              {tables.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8 px-2">
                  No tables available
                </p>
              ) : (
                tables.map((table) => (
                  <button
                    key={table.name}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-muted/50 transition-colors group flex items-center justify-between"
                    onClick={() =>
                      handleQuickQuery(`SELECT * FROM ${table.name} LIMIT 10`)
                    }
                  >
                    <span className="truncate font-mono text-xs">
                      {table.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
                      {table.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Messages */}
        <ScrollArea ref={scrollRef} className="flex-1 scrollbar-thin">
          <div className="max-w-4xl mx-auto px-4 py-6">
            {messages.length === 0 ? (
              <EmptyState onQuickQuery={handleQuickQuery} tables={tables} />
            ) : (
              <div className="space-y-6">
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {isLoading && <LoadingIndicator />}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border/50 bg-background/80 backdrop-blur-xl">
          <form
            onSubmit={handleSubmit}
            className="max-w-4xl mx-auto px-4 py-4"
          >
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/30 to-accent/30 rounded-xl blur opacity-0 group-focus-within:opacity-50 transition-opacity" />
              <div className="relative flex items-center gap-2 bg-card border border-border rounded-xl px-4">
                <Terminal className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Write SQL or ask a question..."
                  disabled={isLoading}
                  className="flex-1 h-12 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 font-mono text-sm"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isLoading || !input.trim()}
                  className="rounded-lg"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Press Enter to execute query
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  onQuickQuery,
  tables,
}: {
  onQuickQuery: (sql: string) => void;
  tables: { name: string; type: string }[];
}) {
  const suggestions = [
    { label: "Show all tables", query: "SHOW TABLES" },
    ...(tables.length > 0
      ? [
          {
            label: `Preview ${tables[0].name}`,
            query: `SELECT * FROM ${tables[0].name} LIMIT 10`,
          },
          {
            label: `Describe ${tables[0].name}`,
            query: `DESCRIBE ${tables[0].name}`,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-primary/20 rounded-2xl blur-xl" />
        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-xl">
          <Sparkles className="h-8 w-8 text-primary-foreground" />
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-2">Query Your Data</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        Write SQL queries directly or describe what you're looking for.
        Results appear instantly.
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        {suggestions.map((s) => (
          <button
            key={s.query}
            onClick={() => onQuickQuery(s.query)}
            className="px-4 py-2 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-card/80 transition-all text-sm font-mono"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div
        className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
          isUser
            ? "bg-muted"
            : "bg-gradient-to-br from-primary to-primary/80"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Sparkles className="h-4 w-4 text-primary-foreground" />
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 ${isUser ? "text-right" : ""}`}>
        {isUser ? (
          <div className="inline-block max-w-[85%] text-left">
            <div className="px-4 py-2.5 rounded-2xl rounded-tr-md bg-primary text-primary-foreground">
              <p className="font-mono text-sm whitespace-pre-wrap break-words">
                {message.content}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="prose prose-sm prose-invert max-w-none">
              <p
                className="text-sm"
                dangerouslySetInnerHTML={{
                  __html: message.content
                    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                    .replace(/`(.*?)`/g, "<code>$1</code>")
                    .replace(/\n/g, "<br/>"),
                }}
              />
            </div>

            {message.error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive font-mono">
                  {message.error}
                </p>
              </div>
            )}

            {message.queryResult && (
              <QueryResultTable result={message.queryResult} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LoadingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
        <Sparkles className="h-4 w-4 text-primary-foreground" />
      </div>
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">Executing query...</span>
      </div>
    </div>
  );
}

function QueryResultTable({ result }: { result: QueryResult }) {
  const [copied, setCopied] = useState(false);

  if (result.rowCount === 0) {
    return (
      <div className="text-sm text-muted-foreground italic p-4 rounded-lg border border-border/50 bg-muted/20">
        Query returned no results
      </div>
    );
  }

  const maxRows = 100;
  const displayRows = result.rows.slice(0, maxRows);

  const copyAsCSV = () => {
    const csv = [
      result.columns.join(","),
      ...result.rows.map((row) =>
        row.map((cell) => (cell === null ? "" : String(cell))).join(",")
      ),
    ].join("\n");
    navigator.clipboard.writeText(csv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-muted/30 border-b border-border/50">
        <span className="text-xs text-muted-foreground font-mono">
          {result.rowCount.toLocaleString()} rows &middot;{" "}
          {result.columns.length} columns
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs"
          onClick={copyAsCSV}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 mr-1" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              Copy CSV
            </>
          )}
        </Button>
      </div>

      {/* Table */}
      <ScrollArea className="max-h-[400px] scrollbar-thin">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              {result.columns.map((col, i) => (
                <TableHead
                  key={i}
                  className="whitespace-nowrap font-mono text-xs h-9 bg-muted/20"
                >
                  {col}
                  <span className="ml-1 text-muted-foreground/60">
                    {result.types[i]}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayRows.map((row, i) => (
              <TableRow key={i} className="border-border/30 hover:bg-muted/20">
                {row.map((cell, j) => (
                  <TableCell
                    key={j}
                    className="whitespace-nowrap font-mono text-xs py-2"
                  >
                    {cell === null ? (
                      <span className="text-muted-foreground/50 italic">
                        null
                      </span>
                    ) : typeof cell === "object" ? (
                      <span className="text-accent">
                        {JSON.stringify(cell)}
                      </span>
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
        <div className="text-xs text-muted-foreground text-center py-2 border-t border-border/50 bg-muted/20">
          Showing {maxRows} of {result.rowCount.toLocaleString()} rows
        </div>
      )}
    </div>
  );
}
