import type { Cable } from "@/types";
import { PROTOCOL_COLORS, PROTOCOL_LABELS } from "@/types";

/** Hex (#rrggbb) to {r,g,b} for jsPDF.setDrawColor. */
function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace("#", "");
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
}

export interface LegendOptions {
  x: number;
  y: number;
  /** Either "vertical" stacked or "horizontal" inline. */
  orientation?: "vertical" | "horizontal";
}

/** Draws a protocol legend on the page using vector primitives — independent of canvas DPI. */
export function drawLegend(
  pdf: import("jspdf").jsPDF,
  protocols: Cable["protocol"][],
  opts: LegendOptions
) {
  const orientation = opts.orientation ?? "vertical";
  const lineLen = 10;
  const rowH = 5;
  const colW = 38;

  pdf.setFontSize(6.5);
  pdf.setTextColor(60, 60, 60);
  pdf.setFont("helvetica", "bold");
  pdf.text("PROTOCOLS", opts.x, opts.y - 1.2);
  pdf.setFont("helvetica", "normal");

  protocols.forEach((proto, i) => {
    const [r, g, b] = hexToRgb(PROTOCOL_COLORS[proto]);
    const ox = orientation === "vertical" ? opts.x : opts.x + i * colW;
    const oy = orientation === "vertical" ? opts.y + i * rowH : opts.y;

    pdf.setDrawColor(r, g, b);
    pdf.setLineWidth(0.6);
    if (proto === "modbus" || proto === "lonworks") {
      pdf.setLineDashPattern([1.4, 0.8], 0);
    } else {
      pdf.setLineDashPattern([], 0);
    }
    pdf.line(ox, oy + 1.4, ox + lineLen, oy + 1.4);
    pdf.setLineDashPattern([], 0);

    pdf.setFontSize(7);
    pdf.setTextColor(30, 30, 30);
    pdf.text(PROTOCOL_LABELS[proto], ox + lineLen + 1.5, oy + 2.2);
  });
}
