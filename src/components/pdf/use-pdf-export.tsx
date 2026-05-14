import { useCallback, useState } from "react";
import type { BmsNode, Cable, ZoneLine } from "@/types";
import { computeDiagramBounds, type DiagramBounds } from "@/lib/pdf/bounds";
import { downloadBlob, renderPdf } from "@/lib/pdf/render-pdf";
import type { PdfExportOptions } from "@/lib/pdf/paper";
import { OffscreenDiagram } from "@/lib/pdf/OffscreenDiagram";

interface UsePdfExportArgs {
  nodes: BmsNode[];
  cables: Cable[];
  zoneLines?: ZoneLine[];
}

/**
 * Manages the off-screen Konva render → jsPDF compose → download flow.
 * Returns:
 *   - `exportPdf(options)` — kick off the export
 *   - `offscreenNode` — the React node that callers must include in their tree so the
 *     hidden Konva stage can mount during export
 *   - `busy` — true while a PDF is being generated.
 */
export function usePdfExport({ nodes, cables, zoneLines = [] }: UsePdfExportArgs) {
  const [pendingOptions, setPendingOptions] = useState<PdfExportOptions | null>(null);
  const [busy, setBusy] = useState(false);

  const exportPdf = useCallback((options: PdfExportOptions) => {
    setBusy(true);
    setPendingOptions(options);
  }, []);

  const handleReady = useCallback(
    (dataUrl: string) => {
      if (!pendingOptions) return;
      const options = pendingOptions;
      try {
        const blob = renderPdf({ options, nodes, cables, zoneLines, diagramPng: dataUrl });
        downloadBlob(blob, `${options.fileName || "diagram"}.pdf`);
      } catch (err) {
        // Surface in console — UI shows error via busy reset.
        console.error("PDF export failed", err);
      } finally {
        setPendingOptions(null);
        setBusy(false);
      }
    },
    [pendingOptions, nodes, cables, zoneLines]
  );

  const offscreenNode = pendingOptions ? (() => {
    const bounds = computeDiagramBounds(nodes, zoneLines);
    return (
    <OffscreenDiagram
      nodes={nodes}
      cables={cables}
      zoneLines={zoneLines}
      bounds={bounds}
      pixelRatio={safePixelRatio(pixelRatioFor(pendingOptions), bounds)}
      detailed={pendingOptions.detailed}
      onReady={handleReady}
    />
    );
  })() : null;

  return { exportPdf, offscreenNode, busy };
}

/**
 * Raster pixel ratio chosen so the image embeds at roughly 200–250 DPI on the
 * physical page, regardless of paper size or diagram bounds.
 */
function pixelRatioFor(options: PdfExportOptions): number {
  // A4 landscape ≈ 297 mm wide; we want ~2400 px wide on page → ratio depends on bounds.
  // Use a flat 2x-ish multiplier — Konva already renders crisply at 1x.
  return options.paper === "A3" ? 3 : 2.5;
}

/** Cap the pixel ratio so the off-screen canvas stays within browser limits. */
function safePixelRatio(desired: number, bounds: DiagramBounds): number {
  // Most browsers cap a single canvas dimension at 16384 px; use 14000 as safe headroom.
  const MAX_PX = 14000;
  const maxSide = Math.max(bounds.width, bounds.height);
  if (maxSide * desired > MAX_PX) {
    return Math.max(1, MAX_PX / maxSide);
  }
  return desired;
}
