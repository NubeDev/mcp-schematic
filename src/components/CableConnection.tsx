import { useMemo, useState, useCallback } from "react";
import { Group, Path, Rect, Text, Circle } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Cable } from "../types";
import { PROTOCOL_COLORS, NODE_SIZES } from "../types";
import { portPosition } from "../hooks/use-port-position";
import {
  routeCable,
  polylineToRoundedPath,
  polylineMidpoint,
  type Rect as RouteRect,
} from "../lib/route-cable";

interface Props {
  cable: Cable;
  nodes: BmsNode[];
  /** Light = paper background; dark = navy blueprint. */
  dark: boolean;
  /** Highlight the cable when one of its endpoints is selected. */
  highlighted: boolean;
  /** Called on right-click to delete the cable. */
  onDelete?: () => void;
  /** Called on left-click to select the cable. */
  onClick?: () => void;
  /** Whether this cable is currently selected. */
  selected?: boolean;
  /** Called when the user drags bend handles to override routing waypoints. */
  onWaypointsChange?: (waypoints: { x: number; y: number }[]) => void;
}

const CORNER_R = 6;
const SNAP = 8; // grid snap for dragging

function snap(v: number): number {
  return Math.round(v / SNAP) * SNAP;
}

function nodeRect(node: BmsNode): RouteRect {
  const defaults = NODE_SIZES[node.type];
  return {
    x: node.x,
    y: node.y,
    w: node.w ?? defaults.w,
    h: node.h ?? defaults.h,
  };
}

export function CableConnection({ cable, nodes, dark, highlighted, onDelete, onClick, selected, onWaypointsChange }: Props) {
  const fromNode = nodes.find((n) => n.id === cable.from.nodeId);
  const toNode = nodes.find((n) => n.id === cable.to.nodeId);
  const fromPort = fromNode?.ports.find((p) => p.id === cable.from.portId);
  const toPort = toNode?.ports.find((p) => p.id === cable.to.portId);

  // Live waypoints while dragging (not yet persisted)
  const [liveWaypoints, setLiveWaypoints] = useState<{ x: number; y: number }[] | null>(null);

  const activeWaypoints = liveWaypoints ?? cable.waypoints;

  const route = useMemo(() => {
    if (!fromNode || !toNode || !fromPort || !toPort) return null;
    const rects = nodes.map(nodeRect);
    const p1 = portPosition(fromNode, fromPort);
    const p2 = portPosition(toNode, toPort);
    const pts = routeCable(
      { x: p1.x, y: p1.y, side: fromPort.side },
      { x: p2.x, y: p2.y, side: toPort.side },
      rects,
      [],
      activeWaypoints,
    );
    return {
      pts,
      d: polylineToRoundedPath(pts, CORNER_R),
      mid: polylineMidpoint(pts),
      p1,
      p2,
    };
  }, [nodes, fromNode, toNode, fromPort, toPort, activeWaypoints]);

  // Bend handles: interior points of the routed polyline (skip first/last = port pins)
  const bendHandles = useMemo(() => {
    if (!route || !selected) return [];
    const { pts } = route;
    // Return all interior points that represent actual bends (direction changes)
    return pts.slice(1, -1);
  }, [route, selected]);

  const handleBendDrag = useCallback((idx: number, e: Konva.KonvaEventObject<DragEvent>) => {
    const pos = e.target.position();
    const snapped = { x: snap(pos.x), y: snap(pos.y) };
    // We use the routed bend points as waypoints; replace the dragged one
    setLiveWaypoints((prev) => {
      const current = prev ?? bendHandles;
      const next = current.map((p, i) => (i === idx ? snapped : p));
      return next;
    });
  }, [bendHandles]);

  const handleBendDragEnd = useCallback((idx: number, e: Konva.KonvaEventObject<DragEvent>) => {
    if (!onWaypointsChange) return;
    const pos = e.target.position();
    const snapped = { x: snap(pos.x), y: snap(pos.y) };
    const current = liveWaypoints ?? bendHandles;
    const next = current.map((p, i) => (i === idx ? snapped : p));
    setLiveWaypoints(null); // clear live; let cable.waypoints drive from now on
    onWaypointsChange(next);
  }, [onWaypointsChange, liveWaypoints, bendHandles]);

  if (!route) return null;
  const { d, mid, p1, p2 } = route;

  const color = PROTOCOL_COLORS[cable.protocol];
  const isDashed = cable.protocol === "modbus" || cable.protocol === "lonworks";

  const labelText = cable.label;
  const labelW = labelText ? labelText.length * 6 + 12 : 0;
  const labelH = 14;
  const chipFill = dark ? "#0e1626" : "#ffffff";
  const chipStroke = color;

  return (
    <Group
      listening={!!onDelete || !!onClick || !!onWaypointsChange}
      onContextMenu={onDelete ? (e) => { e.evt.preventDefault(); onDelete(); } : undefined}
      onClick={onClick ? (e) => { e.cancelBubble = true; onClick(); } : undefined}
      onTap={onClick ? (e) => { e.cancelBubble = true; onClick(); } : undefined}
    >
      {/* Invisible wide hit area so thin cables are easy to click/right-click */}
      {(onDelete || onClick) && (
        <Path
          data={d}
          stroke="transparent"
          strokeWidth={12}
          lineCap="round"
          lineJoin="round"
        />
      )}
      {selected && (
        <Path
          data={d}
          stroke="#2563eb"
          strokeWidth={4}
          lineCap="round"
          lineJoin="round"
          opacity={0.4}
          listening={false}
        />
      )}
      <Path
        data={d}
        stroke={color}
        strokeWidth={highlighted ? 2 : 1.4}
        dash={isDashed ? [6, 4] : undefined}
        lineCap="round"
        lineJoin="round"
        opacity={highlighted ? 1 : 0.95}
        listening={false}
      />
      {/* Endpoint dots inside the port pin so the join looks intentional */}
      <Circle x={p1.x} y={p1.y} radius={2} fill={color} />
      <Circle x={p2.x} y={p2.y} radius={2} fill={color} />

      {/* Draggable bend handles — only shown when selected */}
      {selected && onWaypointsChange && bendHandles.map((pt, idx) => (
        <Circle
          key={idx}
          x={pt.x}
          y={pt.y}
          radius={5}
          fill="#2563eb"
          stroke="#fff"
          strokeWidth={1.5}
          opacity={0.9}
          draggable
          onDragMove={(e) => handleBendDrag(idx, e)}
          onDragEnd={(e) => handleBendDragEnd(idx, e)}
          onClick={(e) => e.cancelBubble = true}
          onTap={(e) => e.cancelBubble = true}
        />
      ))}

      {labelText && (
        <Group x={mid.x - labelW / 2} y={mid.y - labelH / 2}>
          <Rect
            width={labelW}
            height={labelH}
            cornerRadius={2}
            fill={chipFill}
            stroke={chipStroke}
            strokeWidth={1}
          />
          <Text
            x={0}
            y={2}
            width={labelW}
            align="center"
            text={labelText}
            fontSize={9}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={color}
          />
        </Group>
      )}
    </Group>
  );
}
