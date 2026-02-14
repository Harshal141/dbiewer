"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { TableSchema } from "@/types/schema";

export type TableNodeData = TableSchema & {
  onViewDetails?: () => void;
};

function TableNode({ data }: NodeProps) {
  const nodeData = data as unknown as TableNodeData;
  const { name, description, columns, onViewDetails } = nodeData;

  // Collect discriminator column names so we can skip them as separate rows
  const discriminatorNames = new Set<string>();
  for (const col of columns) {
    if (col.conditionalReferences) {
      discriminatorNames.add(col.conditionalReferences.discriminator);
    }
  }

  return (
    <div className="min-w-70 rounded-lg border border-[#00FFA0]/40 bg-[#0f0f0f] shadow-[0_0_20px_rgba(0,255,160,0.05)]">
      {/* Header */}
      <div className="border-b border-[#00FFA0]/20 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#00FFA0]" />
            <span className="text-sm font-semibold tracking-wide text-[#00FFA0]">
              {name}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails?.();
            }}
            className="rounded p-1 text-[#ededed]/30 transition-colors hover:bg-white/5 hover:text-[#00FFA0]"
            title="View details"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
        </div>
        {description && (
          <p className="mt-1 text-[11px] text-[#ededed]/40">{description}</p>
        )}
      </div>

      {/* Columns */}
      <div className="px-1 py-1">
        {columns.map((col, i) => {
          // Skip discriminator columns — they're merged into the poly row
          if (discriminatorNames.has(col.name)) return null;

          const isLast = i === columns.length - 1 ||
            (i === columns.length - 2 && discriminatorNames.has(columns[columns.length - 1]?.name));

          // Polymorphic merged row
          if (col.conditionalReferences) {
            const discName = col.conditionalReferences.discriminator;
            const targets = Object.keys(col.conditionalReferences.mapping);
            return (
              <div
                key={col.name}
                className={`group relative flex items-center justify-between gap-4 px-3 py-1.5 text-xs ${
                  !isLast ? "border-b border-white/5" : ""
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="shrink-0 rounded bg-[#00FFA0]/8 px-1 py-0.5 text-[9px] font-medium text-[#00FFA0]/50"
                    title={`Polymorphic FK via ${discName} → ${targets.join(", ")}`}
                  >
                    POLY
                  </span>
                  <span className="text-[#ededed]/80 truncate">
                    {discName}
                    <span className="text-[#ededed]/30"> / </span>
                    {col.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {targets.map((t) => (
                    <span key={t} className="rounded bg-white/5 px-1 py-0.5 text-[9px] text-[#ededed]/30">
                      {t}
                    </span>
                  ))}
                </div>

                <Handle
                  type="target"
                  position={Position.Left}
                  id={`${col.name}-target`}
                  isConnectable={false}
                  style={{ top: "auto", opacity: 0, pointerEvents: "none" }}
                />
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`${col.name}-source`}
                  isConnectable={false}
                  style={{ top: "auto", opacity: 0, pointerEvents: "none" }}
                />
              </div>
            );
          }

          // Regular column row
          return (
            <div
              key={col.name}
              className={`group relative flex items-center justify-between gap-4 px-3 py-1.5 text-xs ${
                !isLast ? "border-b border-white/5" : ""
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {col.primaryKey && (
                  <span className="shrink-0 text-[10px] text-yellow-400" title="Primary Key">
                    PK
                  </span>
                )}
                {col.references && (
                  <span className="shrink-0 text-[10px] text-[#00FFA0]" title={`FK → ${col.references.table}.${col.references.column}`}>
                    FK
                  </span>
                )}
                <span className="text-[#ededed]/80 truncate">{col.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[#ededed]/30">{col.type}</span>
                {col.default && (
                  <span className="text-[10px] text-[#00FFA0]/40" title={`Default: ${col.default}`}>
                    = {col.default}
                  </span>
                )}
              </div>

              {col.references && (
                <Handle
                  type="target"
                  position={Position.Left}
                  id={`${col.name}-target`}
                  isConnectable={false}
                  style={{ top: "auto", opacity: 0, pointerEvents: "none" }}
                />
              )}
              <Handle
                type="source"
                position={Position.Right}
                id={`${col.name}-source`}
                isConnectable={false}
                style={{ top: "auto", opacity: 0, pointerEvents: "none" }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default memo(TableNode);
