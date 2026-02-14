"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  BackgroundVariant,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import TableNode from "./TableNode";
import TableDetailDrawer from "./TableDetailDrawer";
import JsonEditorPanel from "./JsonEditorPanel";
import type { TableSchema } from "@/types/schema";
import { sampleSchema } from "@/data/sampleSchema";

const nodeTypes = { table: TableNode };

const NODE_GAP_X = 420;
const NODE_GAP_Y = 320;
const COLS = 3;

function schemaToNodes(
  schema: TableSchema[],
  onViewDetails: (tableName: string) => void,
  positionMap?: Map<string, { x: number; y: number }>
): Node[] {
  return schema.map((table, i) => ({
    id: table.name,
    type: "table",
    position: positionMap?.get(table.name) ?? {
      x: 80 + (i % COLS) * NODE_GAP_X,
      y: 80 + Math.floor(i / COLS) * NODE_GAP_Y,
    },
    data: {
      ...table,
      onViewDetails: () => onViewDetails(table.name),
    },
  }));
}

function schemaToEdges(schema: TableSchema[]): Edge[] {
  const edges: Edge[] = [];
  const tableNames = new Set(schema.map((t) => t.name));

  for (const table of schema) {
    for (const col of table.columns) {
      // Direct references
      if (col.references && tableNames.has(col.references.table)) {
        edges.push({
          id: `${col.references.table}-${table.name}-${col.name}`,
          source: col.references.table,
          sourceHandle: `${col.references.column}-source`,
          target: table.name,
          targetHandle: `${col.name}-target`,
          animated: true,
        });
      }

      // Conditional / polymorphic references
      if (col.conditionalReferences) {
        for (const [key, ref] of Object.entries(col.conditionalReferences.mapping)) {
          if (tableNames.has(ref.table)) {
            edges.push({
              id: `poly-${ref.table}-${table.name}-${col.name}-${key}`,
              source: ref.table,
              sourceHandle: `${ref.column}-source`,
              target: table.name,
              targetHandle: `${col.name}-target`,
              animated: true,
              style: { strokeDasharray: "6 3", stroke: "rgba(0,255,160,0.2)", strokeWidth: 1 },
              label: key,
              labelStyle: { fill: "rgba(0,255,160,0.3)", fontSize: 9, fontWeight: 500 },
              labelBgStyle: { fill: "#0a0a0a", fillOpacity: 0.9 },
              labelBgPadding: [6, 3] as [number, number],
              labelBgBorderRadius: 4,
            });
          }
        }
      }
    }
  }

  return edges;
}

function SchemaCanvasInner() {
  const [schema, setSchema] = useState<TableSchema[]>(sampleSchema);
  const [selectedTableName, setSelectedTableName] = useState<string | null>(null);
  const [jsonPanelOpen, setJsonPanelOpen] = useState(false);
  const { setCenter, getNodes } = useReactFlow();

  const positionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const onViewDetails = useCallback(
    (tableName: string) => {
      setSelectedTableName(tableName);
      setJsonPanelOpen(false);

      // Center the clicked node on the canvas
      const rfNodes = getNodes();
      const targetNode = rfNodes.find((n) => n.id === tableName);
      if (targetNode) {
        const nodeWidth = targetNode.measured?.width ?? 280;
        const nodeHeight = targetNode.measured?.height ?? 200;
        setCenter(
          targetNode.position.x + nodeWidth / 2,
          targetNode.position.y + nodeHeight / 2,
          { zoom: 1, duration: 300 }
        );
      }
    },
    [getNodes, setCenter]
  );

  const [nodes, setNodes] = useState<Node[]>(() =>
    schemaToNodes(sampleSchema, onViewDetails)
  );
  const [edges, setEdges] = useState<Edge[]>(() =>
    schemaToEdges(sampleSchema)
  );

  // Rebuild nodes when schema or onViewDetails changes
  const handleSchemaChange = useCallback(
    (newSchema: TableSchema[]) => {
      setSchema(newSchema);
      setNodes(schemaToNodes(newSchema, onViewDetails, positionsRef.current));
      setEdges(schemaToEdges(newSchema));
    },
    [onViewDetails]
  );

  // Also rebuild nodes when onViewDetails ref changes (it shouldn't often, but for correctness)
  // We need to keep node data.onViewDetails in sync
  const displayNodes = useMemo(() => {
    return nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        onViewDetails: () => onViewDetails(node.id),
      },
    }));
  }, [nodes, onViewDetails]);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((nds) => {
      const updated = applyNodeChanges(changes, nds);
      for (const change of changes) {
        if (change.type === "position" && change.position) {
          positionsRef.current.set(change.id, change.position);
        }
      }
      return updated;
    });
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  const selectedTable = selectedTableName
    ? schema.find((t) => t.name === selectedTableName) ?? null
    : null;

  return (
    <div className="flex h-screen w-screen">
      <div className="flex-1 relative">
        <ReactFlow
          nodes={displayNodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            type: "smoothstep",
            animated: true,
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="#2a2a2a"
          />
          <Controls />
        </ReactFlow>
      </div>

      {selectedTable && (
        <TableDetailDrawer
          data={selectedTable}
          onClose={() => setSelectedTableName(null)}
        />
      )}

      <JsonEditorPanel
        schema={schema}
        onSchemaChange={handleSchemaChange}
        isOpen={jsonPanelOpen}
        onToggle={() => {
          setJsonPanelOpen((prev) => {
            if (!prev) setSelectedTableName(null);
            return !prev;
          });
        }}
      />
    </div>
  );
}

export default function SchemaCanvas() {
  return (
    <ReactFlowProvider>
      <SchemaCanvasInner />
    </ReactFlowProvider>
  );
}
