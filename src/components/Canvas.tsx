import { useState, useRef, useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { Stage, Layer } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Cable, ZoneLine } from "../types";
import { NODE_SIZES } from "../types";
import { EquipmentNode } from "./EquipmentNode";
import { CableConnection } from "./CableConnection";
import { ZoneLineShape } from "./ZoneLineShape";
import { autoLayout } from "../hooks/auto-layout";

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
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
  /** Update zone lines (e.g. after dragging). */
  onZonesChange: (zones: ZoneLine[]) => void;
  /** Currently-selected zone, if any. */
  selectedZoneId?: string | null;
  onSelectZone?: (id: string | null) => void;
}

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2.5;

export function Canvas({
  selectedId,
  onSelect,
  onNodesChange,
  dark,
  initialNodes,
  cables = [],
  zoneLines,
  onZonesChange,
  selectedZoneId,
  onSelectZone,
}: Props) {
  const [nodes, setNodes] = useState<BmsNode[]>(initialNodes ?? []);

  // Reset internal nodes when initialNodes changes (e.g. diagram switched)
  useEffect(() => {
    setNodes(initialNodes ?? []);
  }, [initialNodes]);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [stageScale, setStageScale] = useState(1);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);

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
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (e.target === stageRef.current) {
        onSelect(null);
        onSelectZone?.(null);
      }
    },
    [onSelect, onSelectZone],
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
      const { w, h } = NODE_SIZES[n.type];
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
                  cable.from.nodeId === selectedId ||
                  cable.to.nodeId === selectedId;
                return (
                  <CableConnection
                    key={cable.id}
                    cable={cable}
                    nodes={nodes}
                    dark={dark}
                    highlighted={highlighted}
                  />
                );
              })}
              {nodes.map((node) => (
                <EquipmentNode
                  key={node.id}
                  node={node}
                  selected={selectedId === node.id}
                  dark={dark}
                  onSelect={(id) => {
                    onSelect(id);
                    onSelectZone?.(null);
                  }}
                  onDragMove={handleDragMove}
                />
              ))}
            </Layer>
          </Stage>
        )}
      </div>

      {/* Auto-layout button */}
      <button
        onClick={() => setNodes(autoLayout(nodes, cables))}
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

/** Exposes the current node set as a hook so the parent shell can drive
 *  selection lookups without owning Konva state. */
export function useDemoNodes(): BmsNode[] {
  return demoDiagram.nodes;
}
