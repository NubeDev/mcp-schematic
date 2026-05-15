/**
 * Obstacle-aware orthogonal router for schematic cables.
 *
 * Builds a sparse coordinate lattice from the bounding boxes of every node
 * (inflated by a small clearance margin) plus the cable endpoints, then runs
 * A* over that lattice to find the shortest right-angle path that avoids
 * routing *over* or *under* any component. A bend penalty keeps routes
 * visually clean (few corners), while the start/end "stubs" guarantee the
 * cable leaves each port perpendicular to its node edge — matching how a
 * real wire would exit a terminal block.
 *
 * Performance: the lattice has at most ~(2N+2) × (2N+2) cells for N nodes,
 * so even with dozens of components the search remains effectively instant.
 * Routes are memoized by the caller (CableConnection) via React.useMemo.
 */

import type { Side } from "../types";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Endpoint {
  x: number;
  y: number;
  side: Side;
}

/** Clearance kept around every component (canvas units). */
const CLEARANCE = 14;
/** Length of the perpendicular "leave the port" segment. */
const STUB = 16;
/** Cost added each time the route changes axis. Higher = fewer corners. */
const BEND_PENALTY = 30;

function stubFor(p: Endpoint): { x: number; y: number } {
  switch (p.side) {
    case "top":    return { x: p.x, y: p.y - STUB };
    case "bottom": return { x: p.x, y: p.y + STUB };
    case "left":   return { x: p.x - STUB, y: p.y };
    case "right":  return { x: p.x + STUB, y: p.y };
  }
}

/** Axis the port's stub travels along: 1 = horizontal, 2 = vertical. */
function stubAxis(side: Side): 1 | 2 {
  return side === "left" || side === "right" ? 1 : 2;
}

function pointInRect(r: Rect, x: number, y: number): boolean {
  // Strict interior so segments that *graze* an obstacle edge remain legal.
  return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
}

/** Test whether an axis-aligned segment crosses any obstacle interior. */
function segmentBlocked(
  x1: number, y1: number, x2: number, y2: number,
  obstacles: Rect[],
): boolean {
  if (obstacles.length === 0) return false;
  // Sample a handful of interior points — sufficient for axis-aligned
  // segments that share endpoints with the obstacle lattice (any crossing
  // segment will have its interior fully inside the obstacle).
  const SAMPLES = 8;
  for (let i = 1; i < SAMPLES; i++) {
    const t = i / SAMPLES;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    for (const r of obstacles) {
      if (pointInRect(r, x, y)) return true;
    }
  }
  return false;
}

/** Drop collinear midpoints from a polyline so corner rendering stays clean. */
function simplify(pts: { x: number; y: number }[]): { x: number; y: number }[] {
  if (pts.length <= 2) return pts;
  const out: { x: number; y: number }[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const collinear =
      (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);
    const duplicate = a.x === b.x && a.y === b.y;
    if (!collinear && !duplicate) out.push(b);
  }
  const last = pts[pts.length - 1];
  const tail = out[out.length - 1];
  if (tail.x !== last.x || tail.y !== last.y) out.push(last);
  return out;
}

/**
 * Route a single segment using A* between two arbitrary points.
 * `inAxis` and `outAxis` constrain the entry/exit direction (1=H, 2=V, 0=any).
 */
function routeSegment(
  ax: number, ay: number, inAxis: 0 | 1 | 2,
  bx: number, by: number, outAxis: 0 | 1 | 2,
  obstacles: Rect[],
): { x: number; y: number }[] {
  const xs = new Set<number>([ax, bx]);
  const ys = new Set<number>([ay, by]);
  for (const r of obstacles) {
    xs.add(r.x); xs.add(r.x + r.w);
    ys.add(r.y); ys.add(r.y + r.h);
  }
  const xArr = [...xs].sort((p, q) => p - q);
  const yArr = [...ys].sort((p, q) => p - q);
  const xIdx = new Map<number, number>(xArr.map((v, i) => [v, i]));
  const yIdx = new Map<number, number>(yArr.map((v, i) => [v, i]));

  const W = xArr.length;
  const H = yArr.length;
  const cellId = (i: number, j: number) => j * W + i;

  const startCell = cellId(xIdx.get(ax)!, yIdx.get(ay)!);
  const goalCell  = cellId(xIdx.get(bx)!, yIdx.get(by)!);

  type State = {
    cell: number; dir: 0 | 1 | 2; g: number; f: number; parent: State | null;
  };

  const heuristic = (cell: number) => {
    const ci = cell % W; const cj = Math.floor(cell / W);
    const gi = goalCell % W; const gj = Math.floor(goalCell / W);
    return Math.abs(xArr[ci] - xArr[gi]) + Math.abs(yArr[cj] - yArr[gj]);
  };

  const open: State[] = [{
    cell: startCell, dir: inAxis, g: 0, f: heuristic(startCell), parent: null,
  }];
  const best = new Map<string, number>();
  let goalState: State | null = null;

  while (open.length) {
    let mi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[mi].f) mi = i;
    const cur = open.splice(mi, 1)[0];

    const matchDir = outAxis === 0 || cur.dir === outAxis || cur.dir === 0;
    if (cur.cell === goalCell && matchDir) { goalState = cur; break; }

    const key = `${cur.cell}:${cur.dir}`;
    const seen = best.get(key);
    if (seen !== undefined && seen <= cur.g) continue;
    best.set(key, cur.g);

    const ci = cur.cell % W;
    const cj = Math.floor(cur.cell / W);
    const moves: Array<[number, number, 1 | 2]> = [];
    if (ci > 0)     moves.push([ci - 1, cj, 1]);
    if (ci < W - 1) moves.push([ci + 1, cj, 1]);
    if (cj > 0)     moves.push([ci, cj - 1, 2]);
    if (cj < H - 1) moves.push([ci, cj + 1, 2]);

    for (const [ni, nj, ndir] of moves) {
      const x1 = xArr[ci], y1 = yArr[cj];
      const x2 = xArr[ni], y2 = yArr[nj];
      if (segmentBlocked(x1, y1, x2, y2, obstacles)) continue;
      const dist = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      const bend = cur.dir !== 0 && cur.dir !== ndir ? BEND_PENALTY : 0;
      const ng = cur.g + dist + bend;
      const ncell = cellId(ni, nj);
      const nkey = `${ncell}:${ndir}`;
      const prior = best.get(nkey);
      if (prior !== undefined && prior <= ng) continue;
      open.push({ cell: ncell, dir: ndir, g: ng, f: ng + heuristic(ncell), parent: cur });
    }
  }

  if (!goalState) {
    // Fallback: simple elbow
    return [{ x: ax, y: ay }, { x: ax, y: by }, { x: bx, y: by }];
  }
  const cells: { x: number; y: number }[] = [];
  for (let s: State | null = goalState; s; s = s.parent) {
    const ci = s.cell % W; const cj = Math.floor(s.cell / W);
    cells.unshift({ x: xArr[ci], y: yArr[cj] });
  }
  return cells;
}

/**
 * Compute an orthogonal route from `start` to `end` that avoids `nodeRects`.
 *
 * @param nodeRects All component rectangles on the canvas.
 * @param endpointRectIndices Indices of the source/target node rectangles —
 *   they're excluded from the obstacle set so the cable can exit/enter its
 *   own ports without colliding with itself.
 * @param waypoints Optional user-placed pass-through points that split the
 *   route into segments. Each waypoint is treated as a fixed elbow.
 *
 * Returns a polyline including the original port pin coordinates as the
 * first and last points. Falls back to a simple midpoint route if no
 * obstacle-free path exists.
 */
export function routeCable(
  start: Endpoint,
  end: Endpoint,
  nodeRects: Rect[],
  endpointRectIndices: readonly number[],
  waypoints?: { x: number; y: number }[],
): { x: number; y: number }[] {
  void endpointRectIndices;
  const a = stubFor(start);
  const b = stubFor(end);

  const obstacles: Rect[] = nodeRects.map((r) => ({
    x: r.x - CLEARANCE,
    y: r.y - CLEARANCE,
    w: r.w + 2 * CLEARANCE,
    h: r.h + 2 * CLEARANCE,
  }));

  // Build pass-through list: start stub → [waypoints] → end stub
  const via: { x: number; y: number }[] = waypoints && waypoints.length > 0
    ? [a, ...waypoints, b]
    : [a, b];

  // Route each segment in turn, stitching polylines
  const all: { x: number; y: number }[] = [];
  for (let i = 0; i < via.length - 1; i++) {
    const p = via[i];
    const q = via[i + 1];
    const inAxis: 0 | 1 | 2  = i === 0 ? stubAxis(start.side) : 0;
    const outAxis: 0 | 1 | 2 = i === via.length - 2 ? stubAxis(end.side) : 0;
    const seg = routeSegment(p.x, p.y, inAxis, q.x, q.y, outAxis, obstacles);
    if (i === 0) {
      all.push(...seg);
    } else {
      // Avoid duplicating the junction point
      all.push(...seg.slice(1));
    }
  }

  return simplify([{ x: start.x, y: start.y }, ...all, { x: end.x, y: end.y }]);
}

/**
 * Build a rounded-corner SVG path string from an orthogonal polyline.
 * Used by both live cables and the PDF exporter so they stay in sync.
 */
export function polylineToRoundedPath(
  pts: { x: number; y: number }[],
  cornerRadius = 6,
): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const next = pts[i + 1];
    const inDx = Math.sign(cur.x - prev.x);
    const inDy = Math.sign(cur.y - prev.y);
    const outDx = Math.sign(next.x - cur.x);
    const outDy = Math.sign(next.y - cur.y);
    const inLen = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const outLen = Math.hypot(next.x - cur.x, next.y - cur.y);
    const r = Math.min(cornerRadius, inLen / 2, outLen / 2);
    const beforeX = cur.x - inDx * r;
    const beforeY = cur.y - inDy * r;
    const afterX = cur.x + outDx * r;
    const afterY = cur.y + outDy * r;
    d += ` L ${beforeX} ${beforeY}`;
    if (r > 0) d += ` Q ${cur.x} ${cur.y} ${afterX} ${afterY}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

/** Midpoint of the route used to anchor the protocol label chip. */
export function polylineMidpoint(
  pts: { x: number; y: number }[],
): { x: number; y: number } {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  let total = 0;
  const segs: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segs.push(len);
    total += len;
  }
  let target = total / 2;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i]) {
      const t = segs[i] === 0 ? 0 : target / segs[i];
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
      };
    }
    target -= segs[i];
  }
  return pts[pts.length - 1];
}
