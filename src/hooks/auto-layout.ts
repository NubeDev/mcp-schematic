import type { BmsNode, Cable } from "../types";
import { NODE_SIZES } from "../types";

const H_GAP = 48;  // horizontal gap between nodes
const V_GAP = 64;  // vertical gap between tiers

/**
 * Tree-style top-down auto-layout.
 * Builds a DAG from cables (from = parent, to = child), assigns tiers via BFS,
 * then centers each tier horizontally.
 */
export function autoLayout(nodes: BmsNode[], cables: Cable[]): BmsNode[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // Build adjacency: parent → children
  const children = new Map<string, string[]>();
  const hasParent = new Set<string>();

  for (const cable of cables) {
    const fromId = cable.from.nodeId;
    const toId = cable.to.nodeId;
    if (!children.has(fromId)) children.set(fromId, []);
    children.get(fromId)!.push(toId);
    hasParent.add(toId);
  }

  // Roots = nodes with no incoming cable
  const roots = nodes.filter((n) => !hasParent.has(n.id)).map((n) => n.id);
  if (roots.length === 0) roots.push(nodes[0].id); // fallback

  // BFS to assign tiers
  const tier = new Map<string, number>();
  const queue: string[] = [...roots];
  for (const r of roots) tier.set(r, 0);

  while (queue.length > 0) {
    const id = queue.shift()!;
    const t = tier.get(id)!;
    for (const childId of children.get(id) ?? []) {
      // Take the deepest tier if a node has multiple parents
      if (!tier.has(childId) || tier.get(childId)! < t + 1) {
        tier.set(childId, t + 1);
        queue.push(childId);
      }
    }
  }

  // Orphans (no cables at all) go to tier 0
  for (const n of nodes) {
    if (!tier.has(n.id)) tier.set(n.id, 0);
  }

  // Group nodes by tier
  const tiers = new Map<number, string[]>();
  for (const [id, t] of tier) {
    if (!tiers.has(t)) tiers.set(t, []);
    tiers.get(t)!.push(id);
  }

  const maxTier = Math.max(...tiers.keys());

  // Find max tier width to center everything
  let maxTierWidth = 0;
  for (let t = 0; t <= maxTier; t++) {
    const ids = tiers.get(t) ?? [];
    let w = 0;
    for (const id of ids) {
      const node = nodeMap.get(id)!;
      w += NODE_SIZES[node.type].w;
    }
    w += Math.max(0, ids.length - 1) * H_GAP;
    maxTierWidth = Math.max(maxTierWidth, w);
  }

  // Position each tier
  const positioned = new Map<string, { x: number; y: number }>();
  let y = 48;

  for (let t = 0; t <= maxTier; t++) {
    const ids = tiers.get(t) ?? [];
    if (ids.length === 0) continue;

    // Sort children by their parent's x position for visual consistency
    ids.sort((a, b) => {
      const pa = positioned.get(a);
      const pb = positioned.get(b);
      if (pa && pb) return pa.x - pb.x;
      return 0;
    });

    // Calculate total width of this tier
    let tierWidth = 0;
    for (const id of ids) {
      tierWidth += NODE_SIZES[nodeMap.get(id)!.type].w;
    }
    tierWidth += Math.max(0, ids.length - 1) * H_GAP;

    // Start x to center this tier relative to the widest tier
    let x = (maxTierWidth - tierWidth) / 2 + 48;

    let maxH = 0;
    for (const id of ids) {
      const node = nodeMap.get(id)!;
      const { w, h } = NODE_SIZES[node.type];
      positioned.set(id, { x, y });
      x += w + H_GAP;
      maxH = Math.max(maxH, h);
    }

    y += maxH + V_GAP;
  }

  return nodes.map((n) => {
    const pos = positioned.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}
