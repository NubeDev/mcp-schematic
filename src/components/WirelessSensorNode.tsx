import { Group, Rect, Text, Line, Circle, Arc, Ellipse } from "react-konva";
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
const DEFAULT_W = 100;
const DEFAULT_H = 120;
const R = 10;

/* ── Colours ────────────────────────────────────────── */
const LIGHT = {
  body: "#d1d5db",
  bodyEdge: "#6b7280",
  cap: "#9ca3af",
  capEdge: "#6b7280",
  lens: "#e0f2fe",
  lensEdge: "#0ea5e9",
  lcd: "#d8e8d0",
  lcdText: "#2d5016",
  ink: "#4b5563",
  inkSoft: "#64748b",
  selection: "#2563eb",
  seal: "#fbbf24",
  sealEdge: "#d97706",
  bolt: "#78716c",
  boltSlot: "#44403c",
};
const DARK = {
  body: "#374151",
  bodyEdge: "#9ca3af",
  cap: "#4b5563",
  capEdge: "#9ca3af",
  lens: "#0c4a6e",
  lensEdge: "#0ea5e9",
  lcd: "#1a3328",
  lcdText: "#6ee7b7",
  ink: "#e2e8f0",
  inkSoft: "#94a3b8",
  selection: "#60a5fa",
  seal: "#92400e",
  sealEdge: "#fbbf24",
  bolt: "#78716c",
  boltSlot: "#44403c",
};

function portXY(port: Port, w: number, h: number) {
  switch (port.side) {
    case "top":    return { x: w * port.offset, y: 0 };
    case "bottom": return { x: w * port.offset, y: h };
    case "left":   return { x: 0, y: h * port.offset };
    case "right":  return { x: w, y: h * port.offset };
  }
}

export function WirelessSensorNode({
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
  const cx = W / 2;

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

      {/* IP66 rugged enclosure body – rounded heavy rectangle */}
      <Rect
        width={W}
        height={H}
        fill={C.body}
        stroke={C.bodyEdge}
        strokeWidth={1.8}
        cornerRadius={R}
        shadowColor="#000"
        shadowBlur={6}
        shadowOffset={{ x: 0, y: 2 }}
        shadowOpacity={dark ? 0.35 : 0.18}
      />

      {/* Gasket / IP66 seal ring */}
      <Rect
        x={4}
        y={4}
        width={W - 8}
        height={H - 8}
        fill="transparent"
        stroke={C.seal}
        strokeWidth={1.5}
        cornerRadius={R - 2}
        dash={[3, 2]}
      />

      {/* Corner bolts (IP66 style) */}
      {[
        [10, 10],
        [W - 10, 10],
        [10, H - 10],
        [W - 10, H - 10],
      ].map(([bx, by], i) => (
        <Group key={i}>
          <Circle x={bx} y={by} radius={4} fill={C.bolt} stroke={C.boltSlot} strokeWidth={0.8} />
          <Line points={[bx - 2.5, by, bx + 2.5, by]} stroke={C.boltSlot} strokeWidth={1} />
          <Line points={[bx, by - 2.5, bx, by + 2.5]} stroke={C.boltSlot} strokeWidth={1} />
        </Group>
      ))}

      {/* Sensor lens / window (circular, like a water meter glass) */}
      <Circle
        x={cx}
        y={38}
        radius={18}
        fill={C.lens}
        stroke={C.lensEdge}
        strokeWidth={1.5}
      />
      {/* Inner glass ring */}
      <Circle
        x={cx}
        y={38}
        radius={13}
        fill="transparent"
        stroke={C.lensEdge}
        strokeWidth={0.6}
        opacity={0.5}
      />

      {/* Reading inside the lens */}
      <Text
        x={cx - 14}
        y={32}
        width={28}
        text="3.2"
        fontSize={13}
        fontFamily="monospace"
        fontStyle="bold"
        fill={dark ? "#7dd3fc" : "#0369a1"}
        align="center"
      />
      <Text
        x={cx - 14}
        y={44}
        width={28}
        text="m³"
        fontSize={8}
        fontFamily="monospace"
        fill={dark ? "#7dd3fc" : "#0369a1"}
        align="center"
        opacity={0.7}
      />

      {/* Wireless antenna icon (three arcs) */}
      {[8, 13, 18].map((r, i) => (
        <Arc
          key={i}
          x={cx}
          y={66}
          innerRadius={r}
          outerRadius={r + 1.2}
          angle={90}
          rotation={-135}
          fill={dark ? "#60a5fa" : "#2563eb"}
          opacity={0.4 + i * 0.2}
        />
      ))}
      {/* Antenna dot */}
      <Circle x={cx} y={66} radius={2.5} fill={dark ? "#60a5fa" : "#2563eb"} />

      {/* Status LED */}
      <Circle x={cx} y={84} radius={3.5} fill={status} stroke="#333" strokeWidth={0.5} />

      {/* IP66 badge */}
      <Rect
        x={cx - 16}
        y={92}
        width={32}
        height={12}
        fill={C.seal}
        stroke={C.sealEdge}
        strokeWidth={0.6}
        cornerRadius={2}
      />
      <Text
        x={cx - 16}
        y={93}
        width={32}
        text="IP66"
        fontSize={8}
        fontFamily="monospace"
        fontStyle="bold"
        fill={dark ? "#fef3c7" : "#78350f"}
        align="center"
      />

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
