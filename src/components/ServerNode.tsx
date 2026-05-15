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

/* ── Default dimensions (upright PC tower) ──────────── */
const DEFAULT_W = 160;
const DEFAULT_H = 260;
const R = 6;

/* ── Theme palette (matches IO16 / RC6 warm style) ── */
const BODY        = "#f3f0e8";
const BODY_EDGE   = "#c8c2b7";
const BODY_SHADOW = "#b8b1a6";
const PANEL_BG    = "#e8e4db";
const LABEL_BG    = "#d9d7d1";
const LABEL_STROKE = "#aaa59b";
const RAIL_BG     = "#f8f5ed";
const INK         = "#4b5563";
const INK_SOFT    = "#64748b";
const SLOT        = "#0f172a";

const DARK_BODY      = "#27313d";
const DARK_EDGE      = "#475569";
const DARK_PANEL     = "#1e293b";
const DARK_LABEL     = "#334155";
const DARK_RAIL      = "#334155";
const DARK_INK       = "#e2e8f0";
const DARK_INK_SOFT  = "#94a3b8";

function portXY(port: Port, w: number, h: number) {
  switch (port.side) {
    case "top":    return { x: w * port.offset, y: 0 };
    case "bottom": return { x: w * port.offset, y: h };
    case "left":   return { x: 0, y: h * port.offset };
    case "right":  return { x: w, y: h * port.offset };
  }
}

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <Group x={x} y={y}>
      <Circle radius={4.5} fill="#8b8578" stroke="#433f39" strokeWidth={0.8} />
      <Line points={[-2.5, -2, 2.5, 2]} stroke="#4a433a" strokeWidth={1} />
    </Group>
  );
}

export function ServerNode({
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
  const body     = dark ? DARK_BODY : BODY;
  const edge     = dark ? DARK_EDGE : BODY_EDGE;
  const panel    = dark ? DARK_PANEL : PANEL_BG;
  const label    = dark ? DARK_LABEL : LABEL_BG;
  const labelStr = dark ? DARK_EDGE : LABEL_STROKE;
  const rail     = dark ? DARK_RAIL : RAIL_BG;
  const ink      = dark ? DARK_INK : INK;
  const inkSoft  = dark ? DARK_INK_SOFT : INK_SOFT;
  const selection = dark ? "#60a5fa" : "#2563eb";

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
          stroke={selection}
          strokeWidth={1.5}
          dash={[4, 3]}
          cornerRadius={R + 1}
          listening={false}
        />
      )}

      {/* Main case */}
      <Rect
        width={W}
        height={H}
        fill={body}
        stroke={edge}
        strokeWidth={1.4}
        cornerRadius={R}
        shadowColor={BODY_SHADOW}
        shadowBlur={8}
        shadowOffset={{ x: 0, y: 3 }}
        shadowOpacity={dark ? 0 : 0.4}
      />

      {/* Left side rail */}
      <Rect x={0} y={0} width={16} height={H} fill={rail} cornerRadius={[R, 0, 0, R]} />
      {/* Side ventilation slots */}
      {[30, 46, 62, 78, 94, 140, 156, 172, 188].map((sy) => (
        <Rect key={`slot-${sy}`} x={0} y={sy} width={8} height={5} fill={dark ? DARK_PANEL : SLOT} cornerRadius={2} />
      ))}

      {/* ── Front panel (right side area) ── */}

      {/* Top label strip */}
      <Rect x={22} y={8} width={W - 32} height={22} fill={label} stroke={labelStr} strokeWidth={0.8} cornerRadius={3} />
      <Text x={28} y={12} text={node.label || "Server"} fontSize={11} fontStyle="bold" fill={ink} />

      {/* Status LED in title bar */}
      <Circle x={W - 20} y={19} radius={3.5} fill={status} stroke={edge} strokeWidth={0.5} />

      {/* ── Optical drive bay ── */}
      <Rect x={22} y={38} width={W - 32} height={24} fill={panel} stroke={edge} strokeWidth={0.8} cornerRadius={2} />
      <Rect x={26} y={43} width={W - 44} height={14} fill={dark ? "#0f172a" : "#2d3748"} cornerRadius={1} />
      <Text x={30} y={45} text="DVD/RW" fontSize={8} fill={dark ? "#94a3b8" : "#94a3b8"} />
      {/* Eject button */}
      <Rect x={W - 32} y={46} width={6} height={8} fill={edge} cornerRadius={1} />

      {/* ── 5.25" drive bays (2x) ── */}
      {[0, 1].map((i) => {
        const by = 70 + i * 30;
        return (
          <Group key={`bay-${i}`}>
            <Rect x={22} y={by} width={W - 32} height={24} fill={panel} stroke={edge} strokeWidth={0.8} cornerRadius={2} />
            <Rect x={26} y={by + 4} width={W - 44} height={16} fill={dark ? "#0f172a" : "#2d3748"} cornerRadius={1} />
            {/* Drive activity LED */}
            <Circle x={30} y={by + 12} radius={2} fill={i === 0 ? "#22c55e" : (dark ? "#1e293b" : "#d9d7d1")} />
            <Text x={36} y={by + 7} text={`HDD ${i}`} fontSize={8} fill={dark ? "#94a3b8" : "#94a3b8"} />
          </Group>
        );
      })}

      {/* ── Centre faceplate / brand area ── */}
      <Rect
        x={22}
        y={136}
        width={W - 32}
        height={56}
        fill={dark ? "#1c2530" : "#f0ede5"}
        stroke={edge}
        strokeWidth={0.8}
        cornerRadius={4}
      />

      {/* Brand label */}
      <Text x={28} y={148} text="✣ BMS" fontSize={16} fontStyle="bold" fill={dark ? "#e2e8f0" : "#555"} />
      <Text x={28} y={168} text="Server" fontSize={12} fill={inkSoft} />

      {/* Decorative mesh lines */}
      {[0, 1, 2, 3].map((i) => (
        <Line
          key={`mesh-${i}`}
          points={[W - 50 + i * 10, 142, W - 36, 186]}
          stroke={dark ? "#334155" : "#d4d4d4"}
          strokeWidth={0.8}
          opacity={0.6}
        />
      ))}

      {/* ── Power button ── */}
      <Circle x={W / 2} y={204} radius={10} fill={panel} stroke={edge} strokeWidth={1} />
      <Circle x={W / 2} y={204} radius={6.5} fill="transparent" stroke="#3b82f6" strokeWidth={1.5} />
      <Line points={[W / 2, 196, W / 2, 199.5]} stroke="#3b82f6" strokeWidth={1.5} />

      {/* Power / HDD LEDs */}
      <Group>
        <Circle x={W / 2 - 16} y={220} radius={2.5} fill="#3b82f6" />
        <Text x={W / 2 - 24} y={224} text="PWR" fontSize={6} fill={inkSoft} />
        <Circle x={W / 2 + 16} y={220} radius={2.5} fill="#22c55e" />
        <Text x={W / 2 + 8} y={224} text="HDD" fontSize={6} fill={inkSoft} />
      </Group>

      {/* ── Front USB / Audio ports ── */}
      <Rect x={W / 2 - 24} y={234} width={16} height={8} fill={dark ? "#0f172a" : "#2d3748"} stroke={edge} strokeWidth={0.6} cornerRadius={1} />
      <Rect x={W / 2 + 8} y={234} width={16} height={8} fill={dark ? "#0f172a" : "#2d3748"} stroke={edge} strokeWidth={0.6} cornerRadius={1} />
      <Text x={W / 2 - 24} y={244} text="USB" fontSize={6} fill={inkSoft} />
      <Text x={W / 2 + 10} y={244} text="USB" fontSize={6} fill={inkSoft} />

      {/* Bottom screws */}
      <Screw x={28} y={H - 10} />
      <Screw x={W - 18} y={H - 10} />

      {/* Clickable flow ports */}
      {node.ports.map((port) => {
        const p = portXY(port, W, H);
        const dx = port.side === "left" ? -24 : port.side === "right" ? 24 : 0;
        const dy = port.side === "top" ? -24 : port.side === "bottom" ? 24 : 0;
        const isClickable = portClickable && !!onPortClick;

        return (
          <Group
            key={port.id}
            listening={isClickable}
            onClick={isClickable ? (e) => { e.cancelBubble = true; onPortClick!(node.id, port.id); } : undefined}
            onTap={isClickable ? (e) => { e.cancelBubble = true; onPortClick!(node.id, port.id); } : undefined}
          >
            <Line points={[p.x, p.y, p.x + dx, p.y + dy]} stroke={edge} strokeWidth={1} opacity={0.6} />
            {isClickable && (
              <Rect x={p.x + dx - 10} y={p.y + dy - 10} width={20} height={20} fill="transparent" />
            )}
            <Circle
              x={p.x + dx}
              y={p.y + dy}
              radius={5}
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
