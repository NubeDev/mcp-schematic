import { Group, Line, Rect, Text } from "react-konva";
import type Konva from "konva";
import {
  ZONE_DEFAULT_COLOR,
  ZONE_STYLE_DASH,
  type ZoneLine,
} from "../types";

interface Props {
  zone: ZoneLine;
  /** Spans the line across this region (the diagram bounding box, padded). */
  region: { minX: number; minY: number; maxX: number; maxY: number };
  selected?: boolean;
  /** Light-vs-dark theme toggle. */
  dark?: boolean;
  /** Stage transform — needed to convert local coords to screen coords in dragBoundFunc. */
  stageScale?: number;
  stagePos?: { x: number; y: number };
  onSelect?: (id: string) => void;
  /**
   * Called while dragging. Either or both of `position` (perpendicular axis)
   * and `labelOffset` (0..1 ratio along the line) may be patched.
   */
  onDragMove?: (
    id: string,
    patch: { position?: number; labelOffset?: number },
  ) => void;
}

const LABEL_FONT = 11;
const LABEL_PAD_X = 8;
const LABEL_PAD_Y = 4;
const LABEL_GAP = 6;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/**
 * A guideline that delimits a zone (e.g. building floor). Renders as a
 * dashed line spanning the diagram bounds with a small label pill that
 * slides along the line.
 *
 * Two independent drag affordances:
 *   • the line itself — drag perpendicular to reposition the whole zone
 *     (Y for horizontal floors, X for vertical sections). The unused axis
 *     is locked so the line stays anchored to the diagram bounds.
 *   • the label pill — drag freely. The perpendicular component repositions
 *     the zone (same as dragging the line); the parallel component slides
 *     the label along the line and is persisted as `labelOffset`.
 */
export function ZoneLineShape({
  zone,
  region,
  selected,
  dark,
  stageScale = 1,
  stagePos = { x: 0, y: 0 },
  onSelect,
  onDragMove,
}: Props) {
  const stroke = zone.color ?? ZONE_DEFAULT_COLOR;
  const dash = ZONE_STYLE_DASH[zone.style ?? "dashed"];
  const labelBg = dark ? "#0e1626" : "#ffffff";
  const labelText = dark ? "#cbd5e1" : "#334155";
  const labelBorder = stroke;

  const horizontal = zone.orientation === "horizontal";
  const lineLength = horizontal
    ? region.maxX - region.minX
    : region.maxY - region.minY;

  // Anchor of the line in stage coords.
  const lineX = horizontal ? region.minX : zone.position;
  const lineY = horizontal ? zone.position : region.minY;

  // Local-space line endpoints (relative to lineX/lineY).
  const linePoints = horizontal
    ? [0, 0, lineLength, 0]
    : [0, 0, 0, lineLength];

  // Label sizing — rough estimate, Konva measures the actual text.
  const labelStr = zone.label?.trim() || "Zone";
  const labelWidth = Math.max(40, labelStr.length * 6.5 + LABEL_PAD_X * 2);
  const labelHeight = LABEL_FONT + LABEL_PAD_Y * 2;

  // Position of the label pill along the line. labelOffset is 0..1 of the
  // line's length. Default = a bit past the start so the pill is visible.
  const rawOffset = zone.labelOffset;
  const labelOffset = clamp01(
    rawOffset === undefined || Number.isNaN(rawOffset) ? 0.02 : rawOffset,
  );
  const labelAlong = labelOffset * lineLength;

  // Stage coords of the label pill's top-left corner. For horizontal zones
  // the pill sits ABOVE the line; for vertical zones it sits to the LEFT.
  const labelStageX = horizontal
    ? lineX + labelAlong
    : lineX - labelWidth - LABEL_GAP;
  const labelStageY = horizontal
    ? lineY - labelHeight - LABEL_GAP
    : lineY + labelAlong;

  // --- Drag handlers ---

  // Line: perpendicular drag only — repositions the whole zone.
  const handleLineDrag = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!onDragMove) return;
    onDragMove(zone.id, {
      position: horizontal ? e.target.y() : e.target.x(),
    });
  };
  // Convert local diagram coords to absolute screen coords for dragBoundFunc.
  const toScreen = (localX: number, localY: number) => ({
    x: localX * stageScale + stagePos.x,
    y: localY * stageScale + stagePos.y,
  });
  const lineDragBound = (pos: { x: number; y: number }) =>
    horizontal
      ? { x: toScreen(region.minX, 0).x, y: pos.y }
      : { x: pos.x, y: toScreen(0, region.minY).y };

  // Label: free drag. Parallel axis -> labelOffset, perpendicular -> position.
  const handleLabelDrag = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!onDragMove) return;
    if (horizontal) {
      const newPosition = e.target.y() + labelHeight + LABEL_GAP;
      const along = e.target.x() - region.minX;
      onDragMove(zone.id, {
        position: newPosition,
        labelOffset: lineLength > 0 ? clamp01(along / lineLength) : 0,
      });
    } else {
      const newPosition = e.target.x() + labelWidth + LABEL_GAP;
      const along = e.target.y() - region.minY;
      onDragMove(zone.id, {
        position: newPosition,
        labelOffset: lineLength > 0 ? clamp01(along / lineLength) : 0,
      });
    }
  };

  return (
    <>
      {/* Line group — anchored to the diagram bounds, draggable on the
       *  perpendicular axis only. */}
      <Group
        x={lineX}
        y={lineY}
        draggable
        onDragMove={handleLineDrag}
        dragBoundFunc={lineDragBound}
        onClick={() => onSelect?.(zone.id)}
        onTap={() => onSelect?.(zone.id)}
      >
        {/* Invisible thicker hit-line so the zone is easy to grab. */}
        <Line
          points={linePoints}
          stroke="transparent"
          strokeWidth={14}
        />
        {/* The visible guideline. */}
        <Line
          points={linePoints}
          stroke={stroke}
          strokeWidth={(zone.strokeWidth ?? 1) + (selected ? 0.75 : 0)}
          dash={dash}
          listening={false}
        />
      </Group>

      {/* Label group — free 2-axis drag. Sits on top so it can be grabbed
       *  even when it overlaps a node. */}
      <Group
        x={labelStageX}
        y={labelStageY}
        draggable
        onDragMove={handleLabelDrag}
        onClick={() => onSelect?.(zone.id)}
        onTap={() => onSelect?.(zone.id)}
      >
        {selected && (
          <Rect
            x={-2}
            y={-2}
            width={labelWidth + 4}
            height={labelHeight + 4}
            stroke={stroke}
            strokeWidth={1}
            dash={[3, 2]}
            cornerRadius={4}
            listening={false}
          />
        )}
        <Rect
          width={labelWidth}
          height={labelHeight}
          cornerRadius={3}
          fill={labelBg}
          stroke={labelBorder}
          strokeWidth={1}
        />
        <Text
          width={labelWidth}
          height={labelHeight}
          text={labelStr}
          align="center"
          verticalAlign="middle"
          fontSize={LABEL_FONT}
          fontStyle="500"
          fill={labelText}
          fontFamily="Geist Variable, Inter, system-ui, sans-serif"
          listening={false}
        />
      </Group>
    </>
  );
}
