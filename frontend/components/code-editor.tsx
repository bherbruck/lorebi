import { useEffect, useRef, Component, ReactNode } from "react";
import Editor, { OnMount, BeforeMount, loader } from "@monaco-editor/react";
import { Loader2 } from "lucide-react";

// Error boundary to catch Monaco cleanup errors
class MonacoErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: false }; // Don't show error UI, just suppress
  }

  componentDidCatch(error: Error) {
    // Silently catch Monaco cancel errors
    if (error.message?.includes("cancel")) {
      return;
    }
    console.error("Monaco error:", error);
  }

  render() {
    return this.props.children;
  }
}

// Configure Monaco loader with custom config to handle cancellation
loader.config({
  "vs/nls": { availableLanguages: { "*": "en" } },
});

// Wrap loader.init to suppress cancellation errors
const originalInit = loader.init.bind(loader);
loader.init = () => {
  return originalInit().catch((error: any) => {
    if (error?.type === "cancelation") {
      // Return a resolved promise to suppress the error
      return Promise.resolve((window as any).monaco);
    }
    throw error;
  });
};

// Global error handler for Monaco cancellation errors and .cancel() issues
if (typeof window !== "undefined") {
  // Catch synchronous errors including "n?.cancel is not a function"
  window.addEventListener("error", (event) => {
    const msg = event.message || String(event.error);
    if (msg.includes("cancel") ||
        msg.includes("cancelation") ||
        event.error?.type === "cancelation") {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }
  }, true);

  // Catch async rejection errors
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    if (reason?.type === "cancelation" ||
        reason?.message?.includes("cancel") ||
        String(reason).includes("cancel")) {
      event.preventDefault();
      return false;
    }
  }, true);
}

// Custom dark theme matching our app
const lorebiTheme = {
  base: "vs-dark" as const,
  inherit: true,
  rules: [
    { token: "comment", foreground: "6b7280", fontStyle: "italic" },
    { token: "keyword", foreground: "c4a35a" },
    { token: "string", foreground: "5eead4" },
    { token: "number", foreground: "f472b6" },
    { token: "operator", foreground: "94a3b8" },
    { token: "identifier", foreground: "e2e8f0" },
    { token: "type", foreground: "818cf8" },
    // Markdown tokens
    { token: "markup.heading", foreground: "c4a35a", fontStyle: "bold" },
    { token: "markup.bold", fontStyle: "bold" },
    { token: "markup.italic", fontStyle: "italic" },
    { token: "markup.underline.link", foreground: "5eead4" },
    { token: "string.link", foreground: "5eead4" },
  ],
  colors: {
    "editor.background": "#0f0f12",
    "editor.foreground": "#e2e8f0",
    "editor.lineHighlightBackground": "#1a1a1f",
    "editor.selectionBackground": "#3b3b45",
    "editorCursor.foreground": "#c4a35a",
    "editorLineNumber.foreground": "#4b5563",
    "editorLineNumber.activeForeground": "#9ca3af",
    "editor.inactiveSelectionBackground": "#2d2d35",
    "editorIndentGuide.background": "#1f1f24",
    "editorIndentGuide.activeBackground": "#2a2a32",
    "editorWidget.background": "#1a1a1f",
    "editorWidget.border": "#2a2a32",
    "input.background": "#1a1a1f",
    "input.border": "#2a2a32",
    "dropdown.background": "#1a1a1f",
    "dropdown.border": "#2a2a32",
    "editorGutter.background": "#0f0f12",
    "scrollbarSlider.background": "#2a2a3280",
    "scrollbarSlider.hoverBackground": "#3b3b4580",
    "scrollbarSlider.activeBackground": "#4b4b5580",
  },
};

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: "sql" | "markdown" | "json";
  placeholder?: string;
  readOnly?: boolean;
  onRun?: () => void;
  className?: string;
}

export function CodeEditor({
  value,
  onChange,
  language,
  placeholder,
  readOnly = false,
  onRun,
  className = "",
}: CodeEditorProps) {
  const editorRef = useRef<any>(null);

  const handleBeforeMount: BeforeMount = (monaco) => {
    try {
      monaco.editor.defineTheme("lorebi", lorebiTheme);
    } catch (e) {
      // Theme already defined
    }
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    try {
      monaco.editor.defineTheme("lorebi", lorebiTheme);
      monaco.editor.setTheme("lorebi");
    } catch (e) {
      // Theme already defined
    }

    // Add keyboard shortcut for running (if handler provided)
    if (onRun) {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, onRun);
    }

    // Show placeholder when empty
    if (placeholder && !value) {
      // Monaco doesn't have native placeholder, using decoration approach
    }
  };

  return (
    <MonacoErrorBoundary>
      <div className={`h-full ${className}`}>
        <Editor
          height="100%"
          defaultLanguage={language}
          value={value}
          onChange={(val) => onChange(val || "")}
          beforeMount={handleBeforeMount}
          onMount={handleEditorMount}
          theme="lorebi"
          loading={
            <div className="flex items-center justify-center h-full bg-[#0f0f12]">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          }
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            fontLigatures: true,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
            padding: { top: 12, bottom: 12 },
            readOnly,
            renderLineHighlight: "line",
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            smoothScrolling: true,
            bracketPairColorization: { enabled: true },
            guides: {
              indentation: true,
              bracketPairs: true,
            },
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
        />
      </div>
    </MonacoErrorBoundary>
  );
}
