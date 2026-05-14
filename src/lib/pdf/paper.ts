/** Paper sizes in millimetres (portrait orientation). */
export type PaperSize = "A3" | "A4";
export type Orientation = "portrait" | "landscape";
export type PdfLayout = "schematic" | "presentation";

export const PAPER_SIZES_MM: Record<PaperSize, { w: number; h: number }> = {
  A3: { w: 297, h: 420 },
  A4: { w: 210, h: 297 },
};

/** Resolve final page dimensions in mm given size + orientation. */
export function pageDimensionsMm(size: PaperSize, orientation: Orientation) {
  const { w, h } = PAPER_SIZES_MM[size];
  return orientation === "portrait" ? { w, h } : { w: h, h: w };
}

export interface TitleBlockInfo {
  project: string;
  drawing: string;
  drawingNo: string;
  revision: string;
  date: string;
  drawnBy: string;
  scale: string;
}

export interface PdfExportOptions {
  paper: PaperSize;
  orientation: Orientation;
  layout: PdfLayout;
  title: TitleBlockInfo;
  /** File name without extension. */
  fileName: string;
  /** When true, render IO16 nodes with their detailed hardware appearance. */
  detailed?: boolean;
}

export const DEFAULT_TITLE_INFO: TitleBlockInfo = {
  project: "Building Management System",
  drawing: "Network Topology",
  drawingNo: "BMS-001",
  revision: "A",
  date: new Date().toISOString().slice(0, 10),  // YYYY-MM-DD
  drawnBy: "",
  scale: "NTS",
};
