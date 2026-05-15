import { Group, Rect, Text, Line, Circle } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Port } from "../types";
import { STATUS_COLOR } from "../types";

interface Props {
  node: BmsNode;
  selected: boolean;
  dark: boolean;
  onSelect: (id: string) => void;
  onCtrlSelect?: (id: string) => void;
  onDragMove: (id: string, x: number, y: number) => void;
  onDragEnd?: (id: string, x: number, y: number) => void;
  onPortClick?: (nodeId: string, portId: string) => void;
  portClickable?: boolean;
}

/* ── Default dimensions ─────────────────────────────── */
const DEFAULT_W = 120;
const DEFAULT_H = 140;
const R = 8;

/* ── Colours ────────────────────────────────────────── */
const LIGHT = {
  body: "#f3f0e8",
  bodyEdge: "#c8c2b7",
  plate: "#e8e4db",
  plateEdge: "#aaa59b",
  lcd: "#d8e8d0",
  lcdText: "#2d5016",
  ink: "#4b5563",
  inkSoft: "#64748b",
  selection: "#2563eb",
  screw: "#8b8578",
  screwSlot: "#433f39",
};
const DARK = {
  body: "#27313d",
  bodyEdge: "#475569",
  plate: "#1e293b",
  plateEdge: "#334155",
  lcd: "#1a3328",
  lcdText: "#6ee7b7",
  ink: "#e2e8f0",
  inkSoft: "#94a3b8",
  selection: "#60a5fa",
  screw: "#8b8578",
  screwSlot: "#433f39",
};

function portXY(port: Port, w: number, h: number) {
  switch (port.side) {
    case "top":    return { x: w * port.offset, y: 0 };
    case "bottom": return { x: w * port.offset, y: h };
    case "left":   return { x: 0, y: h * port.offset };
    case "right":  return { x: w, y: h * port.offset };
  }
}

export function WallSensorNode({
  node,
  selected,
  dark,
  onSelect,
  onCtrlSelect,
  onDragMove,
  onDragEnd,
  onPortClick,
  portClickable = false,
}: Props) {
  const C = dark ? DARK : LIGHT;
  const W = node.w ?? DEFAULT_W;
  const H = node.h ?? DEFAULT_H;
  const status = STATUS_COLOR[node.status];

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragMove(node.id, e.target.x(), e.target.y());
  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragEnd?.(node.id, e.target.x(), e.target.y());

  return (
    <Group
      x={node.x}
      y={node.y}
      draggable
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        if (e.evt.ctrlKey || e.evt.metaKey) onCtrlSelect?.(node.id);
        else onSelect(node.id);
      }}
      onTap={() => onSelect(node.id)}
    >
      {/* Selection halo */}
      {selected && (
        <Rect
          x={-4}
          y={-4}
          width={W + 8}
          height={H + 8}
          stroke={C.selection}
          strokeWidth={1.5}
          dash={[4, 3]}
          cornerRadius={R + 2}
          listening={false}
        />
      )}

      {/* Wall mounting plate (shadow behind body) */}
      <Rect
        x={-4}
        y={-2}
        width={W + 8}
        height={H + 4}
        fill={C.plate}
        stroke={C.plateEdge}
        strokeWidth={0.8}
        cornerRadius={R + 2}
        shadowColor="#000"
        shadowBlur={6}
        shadowOffset={{ x: 0, y: 2 }}
        shadowOpacity={dark ? 0.3 : 0.15}
      />

      {/* Main body */}
      <Rect
        width={W}
        height={H}
        fill={C.body}
        stroke={C.bodyEdge}
        strokeWidth={1.2}
        cornerRadius={R}
      />

      {/* Mounting screw holes (top-left, top-right) */}
      <Circle x={14} y={12} radius={3.5} fill={C.screw} stroke={C.screwSlot} strokeWidth={0.8} />
      <Line points={[11, 12, 17, 12]} stroke={C.screwSlot} strokeWidth={1} />
      <Circle x={W - 14} y={12} radius={3.5} fill={C.screw} stroke={C.screwSlot} strokeWidth={0.8} />
      <Line points={[W - 17, 12, W - 11, 12]} stroke={C.screwSlot} strokeWidth={1} />

      {/* LCD display area */}
      <Rect
        x={14}
        y={28}
        width={W - 28}
        height={44}
        fill={C.lcd}
        stroke={C.bodyEdge}
        strokeWidth={0.8}
        cornerRadius={3}
      />

      {/* Temperature reading */}
      <Text
        x={18}
        y={34}
        width={W - 36}
        text="72.4°F"
        fontSize={22}
        fontFamily="monospace"
        fontStyle="bold"
        fill={C.lcdText}
        align="center"
      />
      <Text
        x={18}
        y={58}
        width={W - 36}
        text="TEMP"
        fontSize={9}
        fill={C.lcdText}
        align="center"
        opacity={0.7}
      />

      {/* Humidity bar area */}
      <Rect
        x={14}
        y={80}
        width={W - 28}
        height={18}
        fill={C.lcd}
        stroke={C.bodyEdge}
        strokeWidth={0.6}
        cornerRadius={2}
      />
      <Rect
        x={16}
        y={82}
        width={(W - 32) * 0.55}
        height={14}
        fill={dark ? "#2563eb" : "#3b82f6"}
        cornerRadius={1.5}
        opacity={0.7}
      />
      <Text
        x={14}
        y={82}
        width={W - 28}
        text="55% RH"
        fontSize={10}
        fontFamily="monospace"
        fill={dark ? "#e2e8f0" : "#1e3a5f"}
        align="center"
      />

      {/* Status LED */}
      <Circle x={W / 2} y={108} radius={3.5} fill={status} stroke="#333" strokeWidth={0.5} />

      {/* Ventilation slots */}
      {[0, 1, 2].map((i) => (
        <Rect
          key={i}
          x={W / 2 - 20 + i * 16}
          y={118}
          width={8}
          height={2}
          fill={C.bodyEdge}
          cornerRadius={1}
        />
      ))}

      {/* Label */}
      <Text
        x={4}
        y={H - 14}
        width={W - 8}
        text={`${node.tag}`}
        fontSize={8}
        fill={C.inkSoft}
        align="center"
        ellipsis
        wrap="none"
      />

      {/* Ports */}
      {node.ports.map((port) => {
        const p = portXY(port, W, H);
        const dx = port.side === "left" ? -20 : port.side === "right" ? 20 : 0;
        const dy = port.side === "top" ? -20 : port.side === "bottom" ? 20 : 0;
        const isClickable = portClickable && !!onPortClick;

        return (
          <Group
            key={port.id}
            listening={isClickable}
            onClick={isClickable ? (e) => { e.cancelBubble = true; onPortClick!(node.id, port.id); } : undefined}
            onTap={isClickable ? (e) => { e.cancelBubble = true; onPortClick!(node.id, port.id); } : undefined}
          >
            <Line
              points={[p.x, p.y, p.x + dx, p.y + dy]}
              stroke={C.bodyEdge}
              strokeWidth={1}
              opacity={0.6}
            />
            {isClickable && (
              <Rect x={p.x + dx - 10} y={p.y + dy - 10} width={20} height={20} fill="transparent" />
            )}
            <Circle
              x={p.x + dx}
              y={p.y + dy}
              radius={4.5}
              fill={isClickable ? "#2563eb" : dark ? "#0f172a" : "#ffffff"}
              stroke={isClickable ? "#2563eb" : dark ? "#94a3b8" : "#475569"}
              strokeWidth={isClickable ? 2 : 1}
              listening={false}
            />
          </Group>
        );
      })}
    </Group>
  );
}
