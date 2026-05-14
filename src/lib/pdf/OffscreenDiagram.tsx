import { useEffect, useRef } from "react";
import { Stage, Layer } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Cable, ZoneLine } from "@/types";
import { EquipmentNode } from "@/components/EquipmentNode";
import { CableConnection } from "@/components/CableConnection";
import { ZoneLineShape } from "@/components/ZoneLineShape";
import type { DiagramBounds } from "./bounds";

interface Props {
  nodes: BmsNode[];
  cables: Cable[];
  zoneLines?: ZoneLine[];
  bounds: DiagramBounds;
  /** Multiplier applied to the natural pixel size of the diagram. Higher = sharper PDF. */
  pixelRatio: number;
  /** Called once Konva has drawn the off-screen stage with a PNG data-URL. */
  onReady: (dataUrl: string) => void;
}

/**
 * Mounts a hidden React-Konva stage sized exactly to the diagram bounds and
 * resolves with a PNG data-URL once it has rendered. Used only during PDF export.
 */
export function OffscreenDiagram({
  nodes,
  cables,
  zoneLines = [],
  bounds,
  pixelRatio,
  onReady,
}: Props) {
  const stageRef = useRef<Konva.Stage>(null);

  useEffect(() => {
    // Wait one paint frame so Konva has flushed the initial draw.
    const handle = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const url = stage.toDataURL({ pixelRatio, mimeType: "image/png" });
        onReady(url);
      });
    });
    return () => cancelAnimationFrame(handle);
  }, [onReady, pixelRatio]);

  // Region used by zone lines — the full bounding box (already padded).
  const region = {
    minX: bounds.minX,
    minY: bounds.minY,
    maxX: bounds.maxX,
    maxY: bounds.maxY,
  };

  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        left: -100000,
        top: 0,
        pointerEvents: "none",
        opacity: 0,
        background: "#ffffff",
      }}
    >
      <Stage
        ref={stageRef}
        width={bounds.width}
        height={bounds.height}
        x={-bounds.minX}
        y={-bounds.minY}
      >
        <Layer>
          {zoneLines.map((zone) => (
            <ZoneLineShape
              key={zone.id}
              zone={zone}
              region={region}
              dark={false}
            />
          ))}
          {cables.map((cable) => (
            <CableConnection
              key={cable.id}
              cable={cable}
              nodes={nodes}
              dark={false}
              highlighted={false}
            />
          ))}
          {nodes.map((node) => (
            <EquipmentNode
              key={node.id}
              node={node}
              selected={false}
              dark={false}
              onSelect={() => undefined}
              onDragMove={() => undefined}
            />
          ))}
        </Layer>
      </Stage>
    </div>
  );
}
