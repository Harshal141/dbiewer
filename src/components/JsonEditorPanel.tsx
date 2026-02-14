"use client";

import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import type { TableSchema } from "@/types/schema";

function highlightJson(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  // Match JSON keys (quoted strings before a colon)
  const regex = /("(?:[^"\\]|\\.)*")\s*:/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // Text before this key
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    // The key itself in accent color
    parts.push(
      <span key={match.index} className="text-[#00FFA0]/80">
        {match[1]}
      </span>
    );
    parts.push(":");
    lastIndex = match.index + match[0].length;
  }

  // Remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

interface JsonEditorPanelProps {
  schema: TableSchema[];
  onSchemaChange: (schema: TableSchema[]) => void;
  isOpen: boolean;
  onToggle: () => void;
}

type ViewMode = "tree" | "raw";

export default function JsonEditorPanel({
  schema,
  onSchemaChange,
  isOpen,
  onToggle,
}: JsonEditorPanelProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("tree");
  const [rawText, setRawText] = useState("");
  const [rawError, setRawError] = useState<string | null>(null);
  const rawPreRef = useRef<HTMLPreElement>(null);

  // Sync raw text when switching to raw mode or when schema changes externally
  useEffect(() => {
    if (viewMode === "raw") {
      setRawText(JSON.stringify(schema, null, 2));
      setRawError(null);
    }
  }, [schema, viewMode]);

  const handleRawChange = useCallback(
    (value: string) => {
      setRawText(value);
      try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) {
          setRawError("Root must be an array of tables");
          return;
        }
        setRawError(null);
        onSchemaChange(parsed as TableSchema[]);
      } catch (e) {
        setRawError((e as SyntaxError).message);
      }
    },
    [onSchemaChange]
  );

  const handleRawBlur = useCallback(() => {
    // Auto-format on blur if valid
    try {
      const parsed = JSON.parse(rawText);
      setRawText(JSON.stringify(parsed, null, 2));
      setRawError(null);
    } catch {
      // keep as-is if invalid
    }
  }, [rawText]);

  const handleTableUpdate = useCallback(
    (index: number, updatedTable: TableSchema) => {
      const newSchema = [...schema];
      newSchema[index] = updatedTable;
      onSchemaChange(newSchema);
    },
    [schema, onSchemaChange]
  );

  const handleAddTable = useCallback(() => {
    const newTable: TableSchema = {
      name: `new_table_${schema.length + 1}`,
      description: "",
      columns: [
        { name: "id", type: "uuid", primaryKey: true },
      ],
    };
    onSchemaChange([...schema, newTable]);
  }, [schema, onSchemaChange]);

  const handleDeleteTable = useCallback(
    (index: number) => {
      const newSchema = schema.filter((_, i) => i !== index);
      onSchemaChange(newSchema);
    },
    [schema, onSchemaChange]
  );

  return (
    <>
      {/* Toggle tab */}
      <button
        onClick={onToggle}
        className="fixed right-0 top-1/2 z-30 -translate-y-1/2 rounded-l-md border border-r-0 border-[#00FFA0]/20 bg-[#111111] px-2 py-3 text-xs font-mono text-[#00FFA0]/60 transition-all hover:bg-[#1a1a1a] hover:text-[#00FFA0]"
        style={{ right: isOpen ? "440px" : "0px" }}
        title={isOpen ? "Close JSON editor" : "Open JSON editor"}
      >
        {isOpen ? "}" : "{ }"}
      </button>

      {/* Panel */}
      <div
        className={`fixed right-0 top-0 z-20 flex h-full w-[440px] flex-col border-l border-[#00FFA0]/20 bg-[#0a0a0a] transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#00FFA0]/20 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#00FFA0]">Schema</span>
            <div className="flex rounded-md border border-white/10 overflow-hidden">
              <button
                onClick={() => setViewMode("tree")}
                className={`px-2.5 py-1 text-[10px] font-medium transition-colors ${
                  viewMode === "tree"
                    ? "bg-[#00FFA0]/10 text-[#00FFA0]"
                    : "text-[#ededed]/30 hover:text-[#ededed]/50"
                }`}
              >
                Tree
              </button>
              <button
                onClick={() => setViewMode("raw")}
                className={`px-2.5 py-1 text-[10px] font-medium transition-colors border-l border-white/10 ${
                  viewMode === "raw"
                    ? "bg-[#00FFA0]/10 text-[#00FFA0]"
                    : "text-[#ededed]/30 hover:text-[#ededed]/50"
                }`}
              >
                Raw
              </button>
            </div>
          </div>
          <span className="text-[11px] text-[#ededed]/20">
            {schema.length} table{schema.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {viewMode === "tree" ? (
            <div className="p-2 space-y-1">
              {schema.map((table, i) => (
                <CollapsibleTable
                  key={table.name}
                  table={table}
                  onUpdate={(updated) => handleTableUpdate(i, updated)}
                  onDelete={() => handleDeleteTable(i)}
                  defaultExpanded={table.name.startsWith("new_table_")}
                />
              ))}
              <button
                onClick={handleAddTable}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-[#00FFA0]/20 py-2 text-[11px] text-[#00FFA0]/40 transition-colors hover:border-[#00FFA0]/40 hover:bg-[#00FFA0]/5 hover:text-[#00FFA0]/70"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add table
              </button>
            </div>
          ) : (
            <div className="flex flex-col h-full p-2">
              {rawError && (
                <div className="mb-2 rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2">
                  <p className="text-[11px] text-red-400/80 font-mono">{rawError}</p>
                </div>
              )}
              <div className={`relative flex-1 overflow-hidden rounded-md border bg-[#111111] transition-colors ${
                  rawError
                    ? "border-red-500/30 focus-within:border-red-500/50"
                    : "border-white/5 focus-within:border-[#00FFA0]/30"
                }`}>
                <pre
                  ref={rawPreRef}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 overflow-y-auto p-3 font-mono text-xs leading-5 text-[#ededed]/70 whitespace-pre-wrap break-words"
                >
                  {highlightJson(rawText)}
                </pre>
                <textarea
                  value={rawText}
                  onChange={(e) => handleRawChange(e.target.value)}
                  onBlur={handleRawBlur}
                  onScroll={(e) => {
                    if (rawPreRef.current) {
                      rawPreRef.current.scrollTop = e.currentTarget.scrollTop;
                    }
                  }}
                  spellCheck={false}
                  className="relative w-full h-full resize-none bg-transparent p-3 font-mono text-xs leading-5 text-transparent caret-[#00FFA0] outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// --- Collapsible Table Section ---

function CollapsibleTable({
  table,
  onUpdate,
  onDelete,
  defaultExpanded = false,
}: {
  table: TableSchema;
  onUpdate: (updated: TableSchema) => void;
  onDelete: () => void;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [editText, setEditText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync edit text when expanding or when table changes
  useEffect(() => {
    if (expanded) {
      setEditText(JSON.stringify(table, null, 2));
      setError(null);
    }
  }, [expanded, table]);

  // Auto-resize textarea and its wrapper
  useEffect(() => {
    if (textareaRef.current && expanded) {
      textareaRef.current.style.height = "auto";
      const h = textareaRef.current.scrollHeight + "px";
      textareaRef.current.style.height = h;
      // Also size the wrapper div so the pre overlay matches
      const wrapper = textareaRef.current.parentElement;
      if (wrapper) wrapper.style.height = h;
    }
  }, [editText, expanded]);

  const handleChange = useCallback(
    (value: string) => {
      setEditText(value);
      try {
        const parsed = JSON.parse(value);
        setError(null);
        onUpdate(parsed as TableSchema);
      } catch (e) {
        setError((e as SyntaxError).message);
      }
    },
    [onUpdate]
  );

  const handleBlur = useCallback(() => {
    // Auto-format on blur if valid
    try {
      const parsed = JSON.parse(editText);
      const formatted = JSON.stringify(parsed, null, 2);
      setEditText(formatted);
      setError(null);
      onUpdate(parsed as TableSchema);
    } catch {
      // keep as-is
    }
  }, [editText, onUpdate]);

  return (
    <div className="rounded-md border border-white/5 bg-[#111111] overflow-hidden">
      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpanded((prev) => !prev); } }}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-white/2 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`text-[#ededed]/30 transition-transform duration-150 ${
              expanded ? "rotate-90" : ""
            }`}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <div className="h-1.5 w-1.5 rounded-full bg-[#00FFA0]/60" />
          <span className="text-xs font-medium text-[#ededed]/70">{table.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#ededed]/30">
            {table.columns.length} col{table.columns.length !== 1 ? "s" : ""}
          </span>
          {table.indexes && table.indexes.length > 0 && (
            <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#ededed]/30">
              {table.indexes.length} idx
            </span>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded p-0.5 text-[#ededed]/20 transition-colors hover:bg-red-500/10 hover:text-red-400"
            title="Delete table"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Expanded editor */}
      {expanded && (
        <div className="border-t border-white/5 p-2">
          {error && (
            <div className="mb-2 rounded border border-red-500/20 bg-red-500/5 px-2 py-1.5">
              <p className="text-[10px] text-red-400/80 font-mono">{error}</p>
            </div>
          )}
          <div
            className={`relative rounded border bg-[#0a0a0a] transition-colors overflow-hidden ${
              error
                ? "border-red-500/30"
                : "border-white/5 focus-within:border-[#00FFA0]/20"
            }`}
            style={{ minHeight: "80px" }}
          >
            <pre
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden p-2.5 font-mono text-[11px] leading-4.5 text-[#ededed]/60 whitespace-pre-wrap break-words"
            >
              {highlightJson(editText)}
            </pre>
            <textarea
              ref={textareaRef}
              value={editText}
              onChange={(e) => handleChange(e.target.value)}
              onBlur={handleBlur}
              spellCheck={false}
              className="relative w-full resize-none bg-transparent p-2.5 font-mono text-[11px] leading-4.5 text-transparent caret-[#00FFA0] outline-none overflow-hidden"
              style={{ minHeight: "80px" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
