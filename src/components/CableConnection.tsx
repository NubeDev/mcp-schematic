import { Group, Path, Rect, Text, Circle } from "react-konva";
import type { BmsNode, Cable } from "../types";
import { PROTOCOL_COLORS, NODE_SIZES } from "../types";
import { portPosition } from "../hooks/use-port-position";

interface Props {
  cable: Cable;
  nodes: BmsNode[];
  /** Light = paper background; dark = navy blueprint. */
  dark: boolean;
  /** Highlight the cable when one of its endpoints is selected. */
  highlighted: boolean;
  /** Called on right-click to delete the cable. */
  onDelete?: () => void;
}

const CORNER_R = 6;

/** Build an orthogonal (Manhattan) path from p1 → p2, leaving each port
 *  with a short stub in the port's normal direction so the cable visually
 *  "exits" the device terminal before turning. Cubic-style rounded
 *  corners keep the schematic readable while preserving right angles. */
function manhattanPath(
  x1: number,
  y1: number,
  s1: BmsNode["ports"][0]["side"],
  x2: number,
  y2: number,
  s2: BmsNode["ports"][0]["side"],
): string {
  const stub = 16;

  const stubFor = (x: number, y: number, side: typeof s1) => {
    switch (side) {
      case "top":    return { x, y: y - stub };
      case "bottom": return { x, y: y + stub };
      case "left":   return { x: x - stub, y };
      case "right":  return { x: x + stub, y };
    }
  };

  const a = stubFor(x1, y1, s1);
  const b = stubFor(x2, y2, s2);

  // Decide the elbow strategy based on the dominant axis between stubs.
  // We use a simple H/V/H or V/H/V pattern with the midpoint between
  // stubs as the bend coordinate.
  const verticalFirst = s1 === "top" || s1 === "bottom";

  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }, a];

  if (verticalFirst) {
    const midY = (a.y + b.y) / 2;
    pts.push({ x: a.x, y: midY });
    pts.push({ x: b.x, y: midY });
  } else {
    const midX = (a.x + b.x) / 2;
    pts.push({ x: midX, y: a.y });
    pts.push({ x: midX, y: b.y });
  }
  pts.push(b, { x: x2, y: y2 });

  // Convert polyline to path string with rounded corners.
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const next = pts[i + 1];

    // Direction from prev → cur and cur → next
    const inDx = Math.sign(cur.x - prev.x);
    const inDy = Math.sign(cur.y - prev.y);
    const outDx = Math.sign(next.x - cur.x);
    const outDy = Math.sign(next.y - cur.y);

    // Distances available on either side of the corner
    const inLen = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const outLen = Math.hypot(next.x - cur.x, next.y - cur.y);
    const r = Math.min(CORNER_R, inLen / 2, outLen / 2);

    const beforeX = cur.x - inDx * r;
    const beforeY = cur.y - inDy * r;
    const afterX = cur.x + outDx * r;
    const afterY = cur.y + outDy * r;

    d += ` L ${beforeX} ${beforeY}`;
    if (r > 0) {
      d += ` Q ${cur.x} ${cur.y} ${afterX} ${afterY}`;
    }
  }
  d += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;
  return d;
}

/** Find the geometric midpoint of the path so we can place a label chip. */
function midpoint(
  x1: number,
  y1: number,
  s1: BmsNode["ports"][0]["side"],
  x2: number,
  y2: number,
  s2: BmsNode["ports"][0]["side"],
) {
  const verticalFirst = s1 === "top" || s1 === "bottom";
  const stub = 16;
  const a = { x: x1, y: s1 === "top" ? y1 - stub : s1 === "bottom" ? y1 + stub : y1 };
  const b = { x: x2, y: s2 === "top" ? y2 - stub : s2 === "bottom" ? y2 + stub : y2 };
  if (verticalFirst) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function CableConnection({ cable, nodes, dark, highlighted, onDelete }: Props) {
  const fromNode = nodes.find((n) => n.id === cable.from.nodeId);
  const toNode = nodes.find((n) => n.id === cable.to.nodeId);
  if (!fromNode || !toNode) return null;
  const fromPort = fromNode.ports.find((p) => p.id === cable.from.portId);
  const toPort = toNode.ports.find((p) => p.id === cable.to.portId);
  if (!fromPort || !toPort) return null;

  const p1 = portPosition(fromNode, fromPort);
  const p2 = portPosition(toNode, toPort);
  void NODE_SIZES; // size lookup is inside portPosition

  const color = PROTOCOL_COLORS[cable.protocol];
  const isDashed = cable.protocol === "modbus" || cable.protocol === "lonworks";
  const d = manhattanPath(p1.x, p1.y, fromPort.side, p2.x, p2.y, toPort.side);
  const mid = midpoint(p1.x, p1.y, fromPort.side, p2.x, p2.y, toPort.side);

  const labelText = cable.label;
  const labelW = labelText ? labelText.length * 6 + 12 : 0;
  const labelH = 14;
  const chipFill = dark ? "#0e1626" : "#ffffff";
  const chipStroke = color;

  return (
    <Group
      listening={!!onDelete}
      onContextMenu={onDelete ? (e) => { e.evt.preventDefault(); onDelete(); } : undefined}
    >
      {/* Invisible wide hit area so thin cables are easy to right-click */}
      {onDelete && (
        <Path
          data={d}
          stroke="transparent"
          strokeWidth={12}
          lineCap="round"
          lineJoin="round"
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
