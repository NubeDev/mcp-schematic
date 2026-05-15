import type { BmsNode, Port } from "../types";
import { NODE_SIZES, NODE_PIN_OFFSETS } from "../types";

/** Resolve the absolute position of a node port. The port pin sits a few
 *  pixels outside the node body — we add that offset here so cables connect
 *  to the visible terminal, not the body edge. The offset is per-node-type
 *  because each node renderer draws its pin stub at a different distance
 *  (see `NODE_PIN_OFFSETS`). */

export function portPosition(
  node: BmsNode,
  port: Port,
): { x: number; y: number } {
  const defaults = NODE_SIZES[node.type];
  const w = node.w ?? defaults.w;
  const h = node.h ?? defaults.h;
  const off = NODE_PIN_OFFSETS[node.type];
  switch (port.side) {
    case "top":
      return { x: node.x + w * port.offset, y: node.y - off.tb };
    case "bottom":
      return { x: node.x + w * port.offset, y: node.y + h + off.tb };
    case "left":
      return { x: node.x - off.lr, y: node.y + h * port.offset };
    case "right":
      return { x: node.x + w + off.lr, y: node.y + h * port.offset };
  }
}
