import jsPDF from "jspdf";
import type { BmsNode, Cable, ZoneLine } from "@/types";
import { computeDiagramBounds } from "./bounds";
import { buildPresentationPage, buildSchematicPage } from "./page-builders";
import type { PdfExportOptions } from "./paper";

interface RenderArgs {
  options: PdfExportOptions;
  nodes: BmsNode[];
  cables: Cable[];
  zoneLines?: ZoneLine[];
  /** Pre-rendered PNG of the diagram only (no chrome), produced by OffscreenDiagram. */
  diagramPng: string;
}

/**
 * Composes the final PDF document and returns a Blob suitable for download.
 * Pure function — does not touch the DOM or trigger downloads itself.
 */
export function renderPdf({ options, nodes, cables, zoneLines = [], diagramPng }: RenderArgs): Blob {
  const pdf = new jsPDF({
    orientation: options.orientation,
    unit: "mm",
    format: options.paper.toLowerCase(),
    compress: true,
  });

  const bounds = computeDiagramBounds(nodes, zoneLines);
  const protocols = uniqueProtocols(cables);

  if (options.layout === "schematic") {
    buildSchematicPage(pdf, { options, diagramPng, bounds, protocols });
  } else {
    buildPresentationPage(pdf, { options, diagramPng, bounds, protocols });
  }

  pdf.setProperties({
    title: options.title.drawing,
    subject: options.title.project,
    author: options.title.drawnBy || "BMS Diagrams",
    creator: "BMS Diagrams",
  });

  return pdf.output("blob");
}

/** Triggers a browser download for the generated Blob. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Defer revoke — Safari needs the URL to remain alive briefly.
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function uniqueProtocols(cables: Cable[]): Cable["protocol"][] {
  const seen = new Set<Cable["protocol"]>();
  for (const c of cables) seen.add(c.protocol);
  return Array.from(seen);
}
