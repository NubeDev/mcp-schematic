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
const DEFAULT_W = 300;
const DEFAULT_H = 110;
const R = 5;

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
      <Circle radius={5} fill="#8b8578" stroke="#433f39" strokeWidth={0.8} />
      <Line points={[-3, -2, 3, 2]} stroke="#4a433a" strokeWidth={1} />
    </Group>
  );
}

export function EthernetSwitchNode({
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

  const PORT_COUNT = 8;
  const portAreaX = 28;
  const portAreaW = W - 56;
  const portSpacing = portAreaW / PORT_COUNT;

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

      {/* Main enclosure */}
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

      {/* Side rails */}
      <Rect x={0} y={0} width={18} height={H} fill={rail} cornerRadius={[R, 0, 0, R]} />
      <Rect x={W - 18} y={0} width={18} height={H} fill={rail} cornerRadius={[0, R, R, 0]} />

      {/* Mounting screws */}
      <Screw x={9} y={14} />
      <Screw x={9} y={H - 14} />
      <Screw x={W - 9} y={14} />
      <Screw x={W - 9} y={H - 14} />

      {/* Side slots */}
      {[20, 34, 48].map((sy) => (
        <Rect key={`ls-${sy}`} x={0} y={sy} width={8} height={5} fill={dark ? DARK_PANEL : SLOT} cornerRadius={2} />
      ))}
      {[20, 34, 48].map((sy) => (
        <Rect key={`rs-${sy}`} x={W - 8} y={sy} width={8} height={5} fill={dark ? DARK_PANEL : SLOT} cornerRadius={2} />
      ))}

      {/* Title label strip */}
      <Rect x={24} y={6} width={W - 48} height={22} fill={label} stroke={labelStr} strokeWidth={0.8} cornerRadius={3} />
      <Text x={30} y={10} text={node.label || "Ethernet Switch"} fontSize={11} fontStyle="bold" fill={ink} />
      <Text x={W - 86} y={11} width={60} text={node.tag} fontSize={9} fill={inkSoft} align="right" />

      {/* Status LED */}
      <Circle x={W - 30} y={17} radius={3.5} fill={status} stroke={edge} strokeWidth={0.5} />

      {/* Port bay — recessed panel */}
      <Rect x={24} y={34} width={W - 48} height={50} fill={panel} stroke={edge} strokeWidth={0.8} cornerRadius={3} />

      {/* 8x RJ45 ports */}
      {Array.from({ length: PORT_COUNT }).map((_, i) => {
        const px = portAreaX + i * portSpacing + portSpacing / 2;
        return (
          <Group key={`rj45-${i}`}>
            <Rect x={px - 10} y={40} width={20} height={24} fill={dark ? "#0f172a" : "#2d3748"} stroke={dark ? "#475569" : "#1a202c"} strokeWidth={0.8} cornerRadius={1.5} />
            <Rect x={px - 7} y={40} width={14} height={5} fill={dark ? "#334155" : "#4a5568"} cornerRadius={[1.5, 1.5, 0, 0]} />
            {/* Link LED */}
            <Circle x={px - 4} y={68} radius={2} fill={i < 5 ? "#22c55e" : (dark ? "#1e293b" : "#d9d7d1")} />
            {/* Activity LED */}
            <Circle x={px + 4} y={68} radius={2} fill={i < 3 ? "#f59e0b" : (dark ? "#1e293b" : "#d9d7d1")} />
            {/* Port number */}
            <Text x={px - 10} y={73} width={20} text={`${i + 1}`} fontSize={8} fill={inkSoft} align="center" />
          </Group>
        );
      })}

      {/* Power indicator */}
      <Circle x={30} y={92} radius={3} fill="#3b82f6" stroke={edge} strokeWidth={0.4} />
      <Text x={36} y={88} text="PWR" fontSize={7} fill={inkSoft} fontStyle="bold" />

      {/* Bottom label */}
      <Text x={W / 2 - 60} y={H - 14} width={120} text="10/100/1000 Managed" fontSize={7} fill={inkSoft} align="center" opacity={0.7} />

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
