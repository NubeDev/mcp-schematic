import { useState, useRef, useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { Stage, Layer } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Cable, ZoneLine } from "../types";
import { NODE_SIZES } from "../types";
import { EquipmentNode } from "./EquipmentNode";
import { IO16Node } from "./IO16Node";
import { RubixComputeNode } from "./RC6";
import { WallSensorNode } from "./WallSensorNode";
import { EthernetSwitchNode } from "./EthernetSwitchNode";
import { ServerNode } from "./ServerNode";
import { WirelessSensorNode } from "./WirelessSensorNode";
import { CableConnection } from "./CableConnection";
import { ZoneLineShape } from "./ZoneLineShape";
import { autoLayout } from "../hooks/auto-layout";

interface Props {
  selectedIds: Set<string>;
  onSelect: (id: string | null) => void;
  onToggleSelect?: (id: string) => void;
  onSelectAll?: () => void;
  /** Notifies parent when the working set changes (e.g. via drag). */
  onNodesChange?: (nodes: BmsNode[]) => void;
  /** Whether the surrounding shell is in dark mode — controls schematic ink. */
  dark: boolean;
  /** Nodes to display — provided by the parent (from API). */
  initialNodes?: BmsNode[];
  /** Cables to display — provided by the parent (from API). */
  cables?: Cable[];
  /** Zone guidelines (floor/level dividers). Owned by the parent. */
  zoneLines: ZoneLine[];
  onZonesChange: (zones: ZoneLine[]) => void;
  selectedZoneId?: string | null;
  onSelectZone?: (id: string | null) => void;
  /** Called when a node is dropped — persist position. */
  onNodeDragEnd?: (id: string, x: number, y: number) => void;
  /** Called when a new cable is drawn port-to-port. */
  onAddCable?: (from: { nodeId: string; portId: string }, to: { nodeId: string; portId: string }) => void;
  /** Called to delete a cable (right-click or context). */
  onDeleteCable?: (id: string) => void;
  /** Called when the user drags waypoint handles on a selected cable. */
  onUpdateCableWaypoints?: (id: string, waypoints: { x: number; y: number }[]) => void;
  /** Called to delete selected nodes/cables via keyboard. */
  onDeleteSelected?: () => void;
  /** Currently selected cable ID (for click-to-select). */
  selectedCableId?: string | null;
  onSelectCable?: (id: string | null) => void;
  /** When set, ports are clickable for reconnecting a cable end. */
  reconnecting?: { cableId: string; end: "from" | "to" } | null;
  onReconnectPort?: (cableId: string, end: "from" | "to", nodeId: string, portId: string) => void;
}

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2.5;

export function Canvas({
  selectedIds,
  onSelect,
  onToggleSelect,
  onSelectAll,
  onNodesChange,
  dark,
  initialNodes,
  cables = [],
  zoneLines,
  onZonesChange,
  selectedZoneId,
  onSelectZone,
  onNodeDragEnd,
  onAddCable,
  onDeleteCable,
  onDeleteSelected,
  selectedCableId,
  onSelectCable,
  reconnecting,
  onReconnectPort,
  onUpdateCableWaypoints,
}: Props) {
  const [nodes, setNodes] = useState<BmsNode[]>(initialNodes ?? []);
  /** Pending cable source: { nodeId, portId } while user picks the second port. */
  const [pendingCable, setPendingCable] = useState<{ nodeId: string; portId: string } | null>(null);

  // Reset internal nodes when initialNodes changes (e.g. from polling)
  useEffect(() => {
    setNodes(initialNodes ?? []);
  }, [initialNodes]);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [stageScale, setStageScale] = useState(1);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);

  // Keyboard: Delete/Backspace to delete selected, Ctrl+A to select all
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't capture when typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedCableId) {
        e.preventDefault();
        onDeleteCable?.(selectedCableId);
        onSelectCable?.(null);
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.size > 0) {
        e.preventDefault();
        onDeleteSelected?.();
      }
      if (e.key === "a" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onSelectAll?.();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedIds, selectedCableId, onDeleteSelected, onDeleteCable, onSelectCable, onSelectAll]);

  /* Track container size — don't read window dimensions, the canvas
   * lives inside a resizable panel. */
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ w: Math.max(0, Math.floor(r.width)), h: Math.max(0, Math.floor(r.height)) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    onNodesChange?.(nodes);
  }, [nodes, onNodesChange]);

  const handleDragMove = useCallback((id: string, x: number, y: number) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, y } : n)));
  }, []);

  const handleDragEnd = useCallback((id: string, x: number, y: number) => {
    onNodeDragEnd?.(id, x, y);
  }, [onNodeDragEnd]);

  const handlePortClick = useCallback((nodeId: string, portId: string) => {
    console.log("[Canvas] handlePortClick", { nodeId, portId, pendingCable, reconnecting });
    // Reconnect mode: update the cable endpoint
    if (reconnecting) {
      onReconnectPort?.(reconnecting.cableId, reconnecting.end, nodeId, portId);
      return;
    }
    if (!pendingCable) {
      // First port selected
      setPendingCable({ nodeId, portId });
    } else {
      // Second port selected — create cable if different node
      if (pendingCable.nodeId !== nodeId) {
        console.log("[Canvas] Creating cable", { from: pendingCable, to: { nodeId, portId } });
        onAddCable?.(pendingCable, { nodeId, portId });
      }
      setPendingCable(null);
    }
  }, [pendingCable, onAddCable, reconnecting, onReconnectPort]);

  const handleCableDelete = useCallback((id: string) => {
    onDeleteCable?.(id);
  }, [onDeleteCable]);

  const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const direction = e.evt.deltaY < 0 ? 1 : -1;
    const factor = 1 + direction * 0.08;
    const newScale = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, oldScale * factor));

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    setStageScale(newScale);
    setStagePos({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });
  }, []);

  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === stageRef.current) {
        onSelect(null);
        onSelectZone?.(null);
        onSelectCable?.(null);
        setPendingCable(null); // cancel cable drawing on background click
      }
    },
    [onSelect, onSelectZone, onSelectCable],
  );

  const handleZoneDrag = useCallback(
    (id: string, patch: { position?: number; labelOffset?: number }) => {
      onZonesChange(
        zoneLines.map((z) => (z.id === id ? { ...z, ...patch } : z)),
      );
    },
    [onZonesChange, zoneLines],
  );

  /* Region used by zone lines to span the whole diagram. We pad the node
   * bounding box so the line extends past the leftmost/rightmost equipment. */
  const zoneRegion = useMemo(() => {
    const PAD = 80;
    if (nodes.length === 0) {
      return { minX: -PAD, minY: -PAD, maxX: 1200 + PAD, maxY: 800 + PAD };
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      const { w: defaultW, h: defaultH } = NODE_SIZES[n.type];
      const w = n.w ?? defaultW;
      const h = n.h ?? defaultH;
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x + w > maxX) maxX = n.x + w;
      if (n.y + h > maxY) maxY = n.y + h;
    }
    // Also include zone positions so dragging a zone past nodes still spans.
    for (const z of zoneLines) {
      if (z.orientation === "horizontal") {
        if (z.position < minY) minY = z.position;
        if (z.position > maxY) maxY = z.position;
      } else {
        if (z.position < minX) minX = z.position;
        if (z.position > maxX) maxX = z.position;
      }
    }
    return { minX: minX - PAD, minY: minY - PAD, maxX: maxX + PAD, maxY: maxY + PAD };
  }, [nodes, zoneLines]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="schematic-grid absolute inset-0">
        {size.w > 0 && size.h > 0 && (
          <Stage
            ref={stageRef}
            width={size.w}
            height={size.h}
            scaleX={stageScale}
            scaleY={stageScale}
            x={stagePos.x}
            y={stagePos.y}
            draggable
            onWheel={handleWheel}
            onDragEnd={(e) => {
              if (e.target === stageRef.current) {
                setStagePos({ x: e.target.x(), y: e.target.y() });
              }
            }}
            onClick={handleStageClick}
            onTap={handleStageClick}
          >
            <Layer>
              {zoneLines.map((zone) => (
                <ZoneLineShape
                  key={zone.id}
                  zone={zone}
                  region={zoneRegion}
                  selected={selectedZoneId === zone.id}
                  dark={dark}
                  stageScale={stageScale}
                  stagePos={stagePos}
                  onSelect={(id) => {
                    onSelectZone?.(id);
                    onSelect(null);
                  }}
                  onDragMove={handleZoneDrag}
                />
              ))}
              {cables.map((cable) => {
                const highlighted =
                  selectedIds.has(cable.from.nodeId) ||
                  selectedIds.has(cable.to.nodeId);
                return (
                  <CableConnection
                    key={cable.id}
                    cable={cable}
                    nodes={nodes}
                    dark={dark}
                    highlighted={highlighted}
                    selected={selectedCableId === cable.id}
                    onDelete={onDeleteCable ? () => handleCableDelete(cable.id) : undefined}
                    onClick={() => {
                      onSelectCable?.(cable.id);
                      onSelect(null);
                      onSelectZone?.(null);
                    }}
                    onWaypointsChange={onUpdateCableWaypoints
                      ? (wps) => onUpdateCableWaypoints(cable.id, wps)
                      : undefined}
                  />
                );
              })}
              {nodes.map((node) => {
                const NodeComponent = node.type === "io16" ? IO16Node : node.type === "rc6" ? RubixComputeNode : node.type === "wall-sensor" ? WallSensorNode : node.type === "wireless-sensor" ? WirelessSensorNode : node.type === "ethernet-switch" ? EthernetSwitchNode : node.type === "server" ? ServerNode : EquipmentNode;
                return (
                <NodeComponent
                  key={node.id}
                  node={node}
                  selected={selectedIds.has(node.id)}
                  dark={dark}
                  onSelect={(id) => {
                    if (!pendingCable) {
                      onSelect(id);
                      onSelectZone?.(null);
                    }
                  }}
                  onCtrlSelect={onToggleSelect}
                  onDragMove={handleDragMove}
                  onDragEnd={handleDragEnd}
                  onPortClick={(onAddCable || reconnecting) ? handlePortClick : undefined}
                  portClickable={!!pendingCable || !!onAddCable || !!reconnecting}
                />);
              })}
            </Layer>
          </Stage>
        )}
      </div>

      {/* Pending cable indicator */}
      {pendingCable && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-md border border-blue-400/60 bg-blue-950/80 px-3 py-1.5 text-xs text-blue-200 backdrop-blur-sm">
          Click a port on another device to complete the connection
          <button
            type="button"
            className="pointer-events-auto ml-2 text-blue-400 underline"
            onClick={() => setPendingCable(null)}
          >
            Cancel
          </button>
        </div>
      )}

      {reconnecting && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-md border border-amber-400/60 bg-amber-950/80 px-3 py-1.5 text-xs text-amber-200 backdrop-blur-sm">
          Click a port to reconnect the {reconnecting.end === "from" ? "source" : "destination"} end
          <button
            type="button"
            className="pointer-events-auto ml-2 text-amber-400 underline"
            onClick={() => onReconnectPort?.(reconnecting.cableId, reconnecting.end, "", "")}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Auto-layout button */}
      <button
        onClick={() => {
          const laid = autoLayout(nodes, cables);
          setNodes(laid);
          // Persist all new positions
          for (const n of laid) onNodeDragEnd?.(n.id, n.x, n.y);
        }}
        className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-md border border-border/60 bg-card/90 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-foreground"
        title="Auto-layout: align nodes top-down"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="4" rx="1" />
          <rect x="14" y="3" width="7" height="4" rx="1" />
          <rect x="3" y="17" width="7" height="4" rx="1" />
          <rect x="14" y="17" width="7" height="4" rx="1" />
          <path d="M6.5 7v3.5a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V7" />
          <path d="M6.5 17v-3.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2V17" />
        </svg>
        Auto Layout
      </button>
    </div>
  );
}


