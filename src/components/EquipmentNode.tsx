import { Group, Rect, Text, Line } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Port } from "../types";
import {
  NODE_SIZES,
  NODE_KIND_TAG,
  STATUS_COLOR,
} from "../types";

interface Props {
  node: BmsNode;
  selected: boolean;
  /** Light if false (paper), dark if true (negative blueprint). */
  dark: boolean;
  onSelect: (id: string) => void;
  onDragMove: (id: string, x: number, y: number) => void;
}

/* Theme-bound color sets. Keep them resolved up front so Konva doesn't
 * have to read DOM each frame. */
const LIGHT = {
  body:        "#ffffff",
  bodyAlt:     "#f8fafc",
  border:      "#475569",
  ink:         "#0f172a",
  inkSoft:     "#475569",
  inkMuted:    "#64748b",
  titleBar:    "#0f172a",
  titleText:   "#f8fafc",
  titleSub:    "#cbd5e1",
  rule:        "#e2e8f0",
  port:        "#ffffff",
  portRing:    "#475569",
  selection:   "#2563eb",
  chip:        "#f1f5f9",
  chipText:    "#0f172a",
};
const DARK = {
  body:        "#1e2a3d",
  bodyAlt:     "#243149",
  border:      "#334467",
  ink:         "#f1f5f9",
  inkSoft:     "#cbd5e1",
  inkMuted:    "#94a3b8",
  titleBar:    "#0e1626",
  titleText:   "#f8fafc",
  titleSub:    "#94a3b8",
  rule:        "#2e3d5d",
  port:        "#0e1626",
  portRing:    "#94a3b8",
  selection:   "#60a5fa",
  chip:        "#0e1626",
  chipText:    "#cbd5e1",
};

const TITLE_H = 22;

function portXY(port: Port, w: number, h: number) {
  switch (port.side) {
    case "top":    return { x: w * port.offset, y: 0 };
    case "bottom": return { x: w * port.offset, y: h };
    case "left":   return { x: 0, y: h * port.offset };
    case "right":  return { x: w, y: h * port.offset };
  }
}

export function EquipmentNode({
  node,
  selected,
  dark,
  onSelect,
  onDragMove,
}: Props) {
  const C = dark ? DARK : LIGHT;
  const { w, h } = NODE_SIZES[node.type];

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragMove(node.id, e.target.x(), e.target.y());
  };

  const status = STATUS_COLOR[node.status];

  return (
    <Group
      x={node.x}
      y={node.y}
      draggable
      onDragMove={handleDragMove}
      onClick={() => onSelect(node.id)}
      onTap={() => onSelect(node.id)}
    >
      {/* Selection halo — drawn outside, doesn't shift geometry */}
      {selected && (
        <Rect
          x={-3}
          y={-3}
          width={w + 6}
          height={h + 6}
          stroke={C.selection}
          strokeWidth={1.5}
          dash={[4, 3]}
          cornerRadius={4}
          listening={false}
        />
      )}

      {/* Body */}
      <Rect
        width={w}
        height={h}
        fill={C.body}
        stroke={C.border}
        strokeWidth={1}
        cornerRadius={3}
      />

      {/* Title bar */}
      <Rect
        x={0}
        y={0}
        width={w}
        height={TITLE_H}
        fill={C.titleBar}
        cornerRadius={[3, 3, 0, 0] as unknown as number}
      />
      {/* Status LED */}
      <Rect
        x={8}
        y={TITLE_H / 2 - 3}
        width={6}
        height={6}
        cornerRadius={3}
        fill={status}
      />
      {/* Tag (engineering id) */}
      <Text
        x={20}
        y={6}
        text={node.tag}
        fontSize={10}
        fontStyle="600"
        fill={C.titleText}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        letterSpacing={0.5}
      />
      {/* Kind tag chip on the right */}
      <Text
        x={0}
        y={6}
        width={w - 8}
        align="right"
        text={NODE_KIND_TAG[node.type]}
        fontSize={9}
        fill={C.titleSub}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        letterSpacing={1}
      />

      {/* Body content: label + model + address line */}
      <Text
        x={10}
        y={TITLE_H + 8}
        width={w - 20}
        text={node.label}
        fontSize={12}
        fontStyle="600"
        fill={C.ink}
        fontFamily="Geist Variable, Inter, system-ui, sans-serif"
        ellipsis
        wrap="none"
      />
      <Text
        x={10}
        y={TITLE_H + 24}
        width={w - 20}
        text={node.model}
        fontSize={10}
        fill={C.inkMuted}
        fontFamily="Geist Variable, Inter, system-ui, sans-serif"
        ellipsis
        wrap="none"
      />

      {/* Bottom rule */}
      <Line
        points={[8, h - 22, w - 8, h - 22]}
        stroke={C.rule}
        strokeWidth={1}
      />

      {/* Address row (mono) */}
      <Text
        x={10}
        y={h - 16}
        width={w - 20}
        text={node.address}
        fontSize={10}
        fill={C.inkSoft}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        ellipsis
        wrap="none"
      />

      {/* Port pins — tiny tick + circle outside the body so cables visibly
       *  connect to a physical-looking terminal */}
      {node.ports.map((port) => {
        const p = portXY(port, w, h);
        const dx = port.side === "left" ? -8 : port.side === "right" ? 8 : 0;
        const dy = port.side === "top" ? -8 : port.side === "bottom" ? 8 : 0;
        return (
          <Group key={port.id} listening={false}>
            <Line
              points={[p.x, p.y, p.x + dx, p.y + dy]}
              stroke={C.border}
              strokeWidth={1}
            />
            <Rect
              x={p.x + dx - 3}
              y={p.y + dy - 3}
              width={6}
              height={6}
              cornerRadius={3}
              fill={C.port}
              stroke={C.portRing}
              strokeWidth={1}
            />
          </Group>
        );
      })}
    </Group>
  );
}
