import jsPDF from "jspdf";
import type { Cable } from "@/types";
import type { DiagramBounds } from "./bounds";
import {
  drawDrawingBorder,
  drawTitleBlock,
  TITLE_BLOCK_HEIGHT_MM,
  TITLE_BLOCK_WIDTH_MM,
} from "./title-block";
import { drawLegend } from "./legend";
import type { PdfExportOptions } from "./paper";
import { pageDimensionsMm } from "./paper";

const PAGE_MARGIN_MM = 8;

interface BuildPageArgs {
  options: PdfExportOptions;
  diagramPng: string;
  bounds: DiagramBounds;
  protocols: Cable["protocol"][];
}

/** Schematic / engineering layout — CAD title block + zone border + light grid. */
export function buildSchematicPage(pdf: jsPDF, args: BuildPageArgs) {
  const { options, diagramPng, bounds, protocols } = args;
  const { w: pageW, h: pageH } = pageDimensionsMm(options.paper, options.orientation);

  // White background.
  pdf.setFillColor(252, 252, 250);
  pdf.rect(0, 0, pageW, pageH, "F");

  const inner = drawDrawingBorder(pdf, pageW, pageH, PAGE_MARGIN_MM);

  // Reserve the lower-right region for the title block.
  const titleBlockTop = pageH - PAGE_MARGIN_MM - TITLE_BLOCK_HEIGHT_MM;
  const titleBlockLeft = pageW - PAGE_MARGIN_MM - TITLE_BLOCK_WIDTH_MM;

  // Drawing region: the inner area minus the title block footprint at the bottom right.
  // We split horizontally so the diagram does not flow under the title block.
  const drawingArea = {
    x: inner.x + 2,
    y: inner.y + 2,
    w: inner.w - 4,
    h: titleBlockTop - inner.y - 6,
  };

  fitImageInto(pdf, diagramPng, drawingArea, bounds);

  // Legend in lower-left of the inner border (above bottom border, left of title block).
  drawLegend(pdf, protocols, {
    x: inner.x + 4,
    y: titleBlockTop + 4,
    orientation: "vertical",
  });

  drawTitleBlock(pdf, pageW, pageH, PAGE_MARGIN_MM, options.title);
  // Reset dash & state.
  pdf.setLineDashPattern([], 0);
  void titleBlockLeft;
}

/** Presentation layout — clean header, big diagram, footer. */
export function buildPresentationPage(pdf: jsPDF, args: BuildPageArgs) {
  const { options, diagramPng, bounds, protocols } = args;
  const { w: pageW, h: pageH } = pageDimensionsMm(options.paper, options.orientation);

  // Cover page with subtle gradient-ish flat background.
  pdf.setFillColor(250, 250, 252);
  pdf.rect(0, 0, pageW, pageH, "F");

  const margin = 14;

  // Header band.
  const headerH = 22;
  pdf.setFillColor(15, 23, 42); // slate-900
  pdf.rect(0, 0, pageW, headerH, "F");
  pdf.setFillColor(37, 99, 235); // accent stripe
  pdf.rect(0, headerH, pageW, 1.2, "F");

  pdf.setTextColor(241, 245, 249);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text(options.title.drawing || "Diagram", margin, 13);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(148, 163, 184);
  pdf.text(options.title.project || "", margin, 18);

  // Right-aligned meta in header.
  pdf.setFontSize(8);
  pdf.setTextColor(203, 213, 225);
  const metaRight = pageW - margin;
  pdf.text(`${options.title.drawingNo}   Rev ${options.title.revision}`, metaRight, 13, {
    align: "right",
  });
  pdf.text(options.title.date, metaRight, 18, { align: "right" });

  // Footer line.
  const footerY = pageH - 14;
  pdf.setDrawColor(220, 224, 230);
  pdf.setLineWidth(0.3);
  pdf.line(margin, footerY, pageW - margin, footerY);

  pdf.setFontSize(7);
  pdf.setTextColor(120, 130, 145);
  pdf.text(options.title.drawnBy ? `Drawn by ${options.title.drawnBy}` : "BMS Diagram Export", margin, footerY + 5);
  pdf.text(`${options.paper} · ${options.orientation}`, pageW - margin, footerY + 5, {
    align: "right",
  });

  // Diagram region.
  const diagramArea = {
    x: margin,
    y: headerH + 8,
    w: pageW - margin * 2,
    h: footerY - headerH - 16,
  };
  fitImageInto(pdf, diagramPng, diagramArea, bounds, { rounded: 2 });

  // Inline legend at the bottom-left under the diagram.
  drawLegend(pdf, protocols, {
    x: margin,
    y: footerY - 7,
    orientation: "horizontal",
  });
}

interface ImageFitOpts {
  /** Optional white card backdrop with rounded corners. */
  rounded?: number;
}

/** Letterboxes the diagram PNG into the area. */
function fitImageInto(
  pdf: jsPDF,
  pngDataUrl: string,
  area: { x: number; y: number; w: number; h: number },
  bounds: DiagramBounds,
  opts: ImageFitOpts = {}
) {
  // White backdrop so the embedded raster blends with the page.
  pdf.setFillColor(255, 255, 255);
  if (opts.rounded) {
    pdf.roundedRect(area.x, area.y, area.w, area.h, opts.rounded, opts.rounded, "F");
  } else {
    pdf.rect(area.x, area.y, area.w, area.h, "F");
  }

  const ratio = bounds.width / bounds.height;
  let drawW = area.w;
  let drawH = drawW / ratio;
  if (drawH > area.h) {
    drawH = area.h;
    drawW = drawH * ratio;
  }
  const drawX = area.x + (area.w - drawW) / 2;
  const drawY = area.y + (area.h - drawH) / 2;

  // jsPDF auto-detects PNG; "FAST" compression keeps file size sane.
  pdf.addImage(pngDataUrl, "PNG", drawX, drawY, drawW, drawH, undefined, "FAST");
}
