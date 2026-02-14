"use client";

import { useState } from "react";
import type { TableSchema } from "@/types/schema";

type Tab = "definition" | "indexes" | "enrichment";

interface TableDetailDrawerProps {
  data: TableSchema;
  onClose: () => void;
}

export default function TableDetailDrawer({ data, onClose }: TableDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<Tab>("definition");

  const tabs: { key: Tab; label: string }[] = [
    { key: "definition", label: "Definition" },
    { key: "indexes", label: "Indexes" },
    { key: "enrichment", label: "Enrichment History" },
  ];

  return (
    <div className="flex h-full w-[440px] shrink-0 flex-col border-l border-[#00FFA0]/20 bg-[#0a0a0a]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#00FFA0]/20 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-[#00FFA0]" />
          <h2 className="text-base font-semibold text-[#00FFA0]">{data.name}</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-[#ededed]/40 transition-colors hover:bg-white/5 hover:text-[#ededed]"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 px-5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-2.5 text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? "border-b-2 border-[#00FFA0] text-[#00FFA0]"
                : "text-[#ededed]/40 hover:text-[#ededed]/60"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === "definition" && <DefinitionTab data={data} />}
        {activeTab === "indexes" && <IndexesTab data={data} />}
        {activeTab === "enrichment" && <EnrichmentTab data={data} />}
      </div>
    </div>
  );
}

function DefinitionTab({ data }: { data: TableSchema }) {
  return (
    <div className="space-y-5">
      {data.description && (
        <div>
          <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#ededed]/30">
            Table Description
          </h3>
          <p className="text-sm text-[#ededed]/70">{data.description}</p>
        </div>
      )}

      <div>
        <h3 className="mb-3 text-[11px] font-medium uppercase tracking-wider text-[#ededed]/30">
          Columns
        </h3>
        <div className="space-y-1">
          {data.columns.map((col) => (
            <div
              key={col.name}
              className="rounded-md border border-white/5 bg-[#111111] px-3 py-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {col.primaryKey && (
                    <span className="rounded bg-yellow-400/10 px-1.5 py-0.5 text-[10px] font-medium text-yellow-400">
                      PK
                    </span>
                  )}
                  {col.references && (
                    <span className="rounded bg-[#00FFA0]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#00FFA0]" title={`→ ${col.references.table}.${col.references.column}`}>
                      FK
                    </span>
                  )}
                  {col.conditionalReferences && (
                    <span className="rounded bg-[#00FFA0]/5 px-1.5 py-0.5 text-[10px] font-medium text-[#00FFA0]/50" title={`Poly → ${Object.keys(col.conditionalReferences.mapping).join(", ")}`}>
                      PFK
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#ededed]/80">{col.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#ededed]/30">{col.type}</span>
                  {col.default && (
                    <span className="text-[10px] text-[#00FFA0]/50">= {col.default}</span>
                  )}
                </div>
              </div>
              {col.description && (
                <p className="mt-1.5 text-[11px] text-[#ededed]/40">{col.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IndexesTab({ data }: { data: TableSchema }) {
  const indexes = data.indexes ?? [];

  if (indexes.length === 0) {
    return (
      <p className="text-sm text-[#ededed]/30">No indexes defined for this table.</p>
    );
  }

  return (
    <div className="space-y-2">
      {indexes.map((idx) => (
        <div
          key={idx.name}
          className="rounded-md border border-white/5 bg-[#111111] px-3 py-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#ededed]/80">{idx.name}</span>
            {idx.unique && (
              <span className="rounded bg-[#00FFA0]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#00FFA0]">
                UNIQUE
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {idx.columns.map((col) => (
              <span
                key={col}
                className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-[#ededed]/50"
              >
                {col}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EnrichmentTab({ data }: { data: TableSchema }) {
  const history = data.enrichmentHistory ?? [];

  if (history.length === 0) {
    return (
      <p className="text-sm text-[#ededed]/30">No enrichment history recorded.</p>
    );
  }

  return (
    <div className="relative space-y-0">
      <div className="absolute left-[7px] top-2 bottom-2 w-px bg-[#00FFA0]/10" />

      {history.map((entry, i) => (
        <div key={i} className="relative flex gap-3 py-3">
          <div className="relative z-10 mt-1 h-[14px] w-[14px] shrink-0 rounded-full border-2 border-[#00FFA0]/30 bg-[#0a0a0a]">
            <div className="absolute inset-[3px] rounded-full bg-[#00FFA0]/60" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="font-medium text-[#ededed]/60">{entry.author}</span>
              <span className="text-[#ededed]/20">|</span>
              <span className="text-[#ededed]/30">
                {new Date(entry.timestamp).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
              <span className="text-[#ededed]/20">|</span>
              <span className="text-[#ededed]/30">{entry.duration}</span>
            </div>

            <p className="mt-1 text-xs text-[#ededed]/70">{entry.comment}</p>

            {entry.decisionLink && (
              <a
                href={entry.decisionLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#00FFA0]/60 transition-colors hover:text-[#00FFA0]"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
                View decision
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
