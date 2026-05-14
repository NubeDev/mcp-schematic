import type { BmsNode, Port } from "../types";
import { NODE_SIZES } from "../types";

/** Resolve the absolute position of a node port. The port pin sits a few
 *  pixels outside the node body — we add that offset here so cables connect
 *  to the visible terminal, not the body edge. */
const PIN_OFFSET = 8;

export function portPosition(
  node: BmsNode,
  port: Port,
): { x: number; y: number } {
  const defaults = NODE_SIZES[node.type];
  const w = node.w ?? defaults.w;
  const h = node.h ?? defaults.h;
  switch (port.side) {
    case "top":
      return { x: node.x + w * port.offset, y: node.y - PIN_OFFSET };
    case "bottom":
      return { x: node.x + w * port.offset, y: node.y + h + PIN_OFFSET };
    case "left":
      return { x: node.x - PIN_OFFSET, y: node.y + h * port.offset };
    case "right":
      return { x: node.x + w + PIN_OFFSET, y: node.y + h * port.offset };
  }
}
