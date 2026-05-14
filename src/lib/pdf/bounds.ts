import type { BmsNode, ZoneLine } from "@/types";
import { NODE_SIZES } from "@/types";

export interface DiagramBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

const PORT_PADDING = 12;
const ZONE_LABEL_PADDING = 60;

/** Compute the axis-aligned bounding box of all nodes (and optional zones). */
export function computeDiagramBounds(
  nodes: BmsNode[],
  zoneLines: ZoneLine[] = [],
): DiagramBounds {
  if (nodes.length === 0 && zoneLines.length === 0) {
    return { minX: 0, minY: 0, maxX: 800, maxY: 600, width: 800, height: 600 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const { w, h } = NODE_SIZES[node.type];
    if (node.x < minX) minX = node.x;
    if (node.y < minY) minY = node.y;
    if (node.x + w > maxX) maxX = node.x + w;
    if (node.y + h > maxY) maxY = node.y + h;
  }

  // Expand bounds so any horizontal/vertical zones are covered.
  for (const zone of zoneLines) {
    if (zone.orientation === "horizontal") {
      if (zone.position < minY) minY = zone.position;
      if (zone.position > maxY) maxY = zone.position;
    } else {
      if (zone.position < minX) minX = zone.position;
      if (zone.position > maxX) maxX = zone.position;
    }
  }

  if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 800; maxY = 600; }

  // Inflate slightly so port labels & shadows are not clipped, and so zone
  // labels (drawn outside the line) have room.
  const pad = zoneLines.length > 0 ? ZONE_LABEL_PADDING : PORT_PADDING;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
