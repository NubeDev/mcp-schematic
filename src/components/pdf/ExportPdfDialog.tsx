import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { BmsNode, Cable, ZoneLine } from "@/types";
import {
  DEFAULT_TITLE_INFO,
  type Orientation,
  type PaperSize,
  type PdfExportOptions,
  type PdfLayout,
  type TitleBlockInfo,
} from "@/lib/pdf/paper";
import { PaperSettingsForm } from "./PaperSettingsForm";
import { TitleBlockForm } from "./TitleBlockForm";
import { usePdfExport } from "./use-pdf-export";

interface Props {
  nodes: BmsNode[];
  cables: Cable[];
  zoneLines?: ZoneLine[];
}

export function ExportPdfDialog({ nodes, cables, zoneLines }: Props) {
  const [open, setOpen] = useState(false);
  const [paper, setPaper] = useState<PaperSize>("A3");
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [layout, setLayout] = useState<PdfLayout>("schematic");
  const [title, setTitle] = useState<TitleBlockInfo>(DEFAULT_TITLE_INFO);
  const [fileName, setFileName] = useState("bms-diagram");
  const [detailed, setDetailed] = useState(true);

  const { exportPdf, offscreenNode, busy } = usePdfExport({ nodes, cables, zoneLines });

  const handleExport = () => {
    const options: PdfExportOptions = {
      paper,
      orientation,
      layout,
      title,
      fileName,
      detailed,
    };
    exportPdf(options);
    // Close the dialog optimistically — download will fire shortly.
    setOpen(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 px-2 text-[12px]"
          >
            <FileDown className="h-3.5 w-3.5" />
            Export PDF
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Export to PDF</DialogTitle>
            <DialogDescription>
              Choose paper, orientation, and layout style. Title block fields appear in the
              schematic title block and the presentation header.
            </DialogDescription>
          </DialogHeader>

          <PaperSettingsForm
            paper={paper}
            orientation={orientation}
            layout={layout}
            onChange={(patch) => {
              if (patch.paper) setPaper(patch.paper);
              if (patch.orientation) setOrientation(patch.orientation);
              if (patch.layout) setLayout(patch.layout);
            }}
          />

          <div className="flex items-center gap-2">
            <input
              id="detailed"
              type="checkbox"
              checked={detailed}
              onChange={(e) => setDetailed(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <label htmlFor="detailed" className="text-[12px] text-foreground">
              Detailed nodes
              <span className="ml-1 text-muted-foreground">(render IO16 hardware appearance)</span>
            </label>
          </div>

          <Separator />

          <TitleBlockForm
            value={title}
            onChange={(patch) => setTitle((prev) => ({ ...prev, ...patch }))}
            schematic={layout === "schematic"}
          />

          <Separator />

          <div className="grid gap-1.5">
            <label htmlFor="filename" className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              File name
            </label>
            <div className="flex items-center gap-2">
              <input
                id="filename"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="flex h-8 w-full rounded-md border border-border bg-background px-2.5 text-[12px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-ring"
              />
              <span className="text-[12px] text-muted-foreground">.pdf</span>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileDown className="mr-1.5 h-3.5 w-3.5" />
              )}
              {busy ? "Generating…" : "Export PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hidden Konva stage that renders the diagram for capture. */}
      {offscreenNode}
    </>
  );
}
