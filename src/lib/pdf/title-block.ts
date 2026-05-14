import type jsPDF from "jspdf";
import type { TitleBlockInfo } from "./paper";

/** Width of the title block in mm. Right-side column on the page. */
export const TITLE_BLOCK_WIDTH_MM = 80;
export const TITLE_BLOCK_HEIGHT_MM = 50;

const MM = (n: number) => n;

/**
 * Draws a CAD-style title block in the bottom-right corner of the current page.
 * Returns the rectangle it occupied so callers can keep clear of it.
 */
export function drawTitleBlock(
  pdf: jsPDF,
  pageW: number,
  pageH: number,
  margin: number,
  info: TitleBlockInfo
) {
  const w = TITLE_BLOCK_WIDTH_MM;
  const h = TITLE_BLOCK_HEIGHT_MM;
  const x = pageW - margin - w;
  const y = pageH - margin - h;

  pdf.setDrawColor(20, 20, 20);
  pdf.setLineWidth(0.4);
  pdf.rect(x, y, w, h);

  // Internal grid: two rows on top, then split below.
  const headerH = 8;
  pdf.line(x, y + headerH, x + w, y + headerH);
  pdf.line(x, y + headerH * 2, x + w, y + headerH * 2);

  // Vertical divider for the lower zone.
  const dividerX = x + w * 0.55;
  pdf.line(dividerX, y + headerH * 2, dividerX, y + h);

  // Horizontal lines in the lower zone (3 cells per side).
  const cellH = (h - headerH * 2) / 3;
  for (let i = 1; i < 3; i++) {
    pdf.line(x, y + headerH * 2 + cellH * i, x + w, y + headerH * 2 + cellH * i);
  }

  // PROJECT (top row).
  pdf.setFontSize(6);
  pdf.setTextColor(110, 110, 110);
  pdf.text("PROJECT", x + 1.5, y + 3);
  pdf.setFontSize(9);
  pdf.setTextColor(20, 20, 20);
  pdf.setFont("helvetica", "bold");
  pdf.text(truncate(info.project, 50), x + 1.5, y + 6.8);
  pdf.setFont("helvetica", "normal");

  // DRAWING TITLE (second row).
  pdf.setFontSize(6);
  pdf.setTextColor(110, 110, 110);
  pdf.text("DRAWING TITLE", x + 1.5, y + headerH + 3);
  pdf.setFontSize(9);
  pdf.setTextColor(20, 20, 20);
  pdf.setFont("helvetica", "bold");
  pdf.text(truncate(info.drawing, 50), x + 1.5, y + headerH + 6.8);
  pdf.setFont("helvetica", "normal");

  // Lower-left grid: drawing no, date, drawn by.
  const leftCells: { label: string; value: string }[] = [
    { label: "DRAWING No.", value: info.drawingNo },
    { label: "DATE", value: info.date },
    { label: "DRAWN BY", value: info.drawnBy || "—" },
  ];
  leftCells.forEach((cell, i) => {
    const cy = y + headerH * 2 + cellH * i;
    pdf.setFontSize(5.5);
    pdf.setTextColor(120, 120, 120);
    pdf.text(cell.label, x + 1.5, cy + 2.5);
    pdf.setFontSize(8);
    pdf.setTextColor(20, 20, 20);
    pdf.text(truncate(cell.value, 28), x + 1.5, cy + cellH - 1.2);
  });

  // Lower-right grid: revision, scale, sheet.
  const rightCells: { label: string; value: string }[] = [
    { label: "REV", value: info.revision },
    { label: "SCALE", value: info.scale },
    { label: "SHEET", value: "1 of 1" },
  ];
  rightCells.forEach((cell, i) => {
    const cy = y + headerH * 2 + cellH * i;
    pdf.setFontSize(5.5);
    pdf.setTextColor(120, 120, 120);
    pdf.text(cell.label, dividerX + 1.5, cy + 2.5);
    pdf.setFontSize(8);
    pdf.setTextColor(20, 20, 20);
    pdf.text(truncate(cell.value, 18), dividerX + 1.5, cy + cellH - 1.2);
  });

  return { x, y, w, h };
}

/**
 * Draws a CAD-style outer border with corner zone markers (A,B,C,1,2,3...).
 * Returns the inner rectangle inside the border for content placement.
 */
export function drawDrawingBorder(pdf: jsPDF, pageW: number, pageH: number, margin: number) {
  const x = margin;
  const y = margin;
  const w = pageW - margin * 2;
  const h = pageH - margin * 2;

  pdf.setDrawColor(20, 20, 20);
  pdf.setLineWidth(0.6);
  pdf.rect(x, y, w, h);
  pdf.setLineWidth(0.2);
  pdf.rect(x + 2, y + 2, w - 4, h - 4);

  // Zone markers along the top/bottom (numbers) and left/right (letters).
  const cols = 8;
  const rows = 5;
  pdf.setFontSize(6);
  pdf.setTextColor(80, 80, 80);
  for (let i = 1; i <= cols; i++) {
    const cx = x + (w / cols) * (i - 0.5);
    pdf.text(String(i), cx, y + 1.4, { align: "center" });
    pdf.text(String(i), cx, y + h - 0.2, { align: "center" });
  }
  const letters = "ABCDEFGH";
  for (let i = 1; i <= rows; i++) {
    const cy = y + (h / rows) * (i - 0.5);
    pdf.text(letters[i - 1], x + 1, cy + 1, { align: "center" });
    pdf.text(letters[i - 1], x + w - 1, cy + 1, { align: "center" });
  }

  return {
    x: x + MM(4),
    y: y + MM(4),
    w: w - MM(8),
    h: h - MM(8),
  };
}

function truncate(str: string, max: number) {
  if (str.length <= max) return str;
  return str.slice(0, max - 1) + "…";
}
