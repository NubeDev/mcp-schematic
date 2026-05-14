import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Orientation, PaperSize, PdfLayout } from "@/lib/pdf/paper";

interface Props {
  paper: PaperSize;
  orientation: Orientation;
  layout: PdfLayout;
  onChange: (patch: { paper?: PaperSize; orientation?: Orientation; layout?: PdfLayout }) => void;
}

export function PaperSettingsForm({ paper, orientation, layout, onChange }: Props) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="paper-size">Paper size</Label>
          <Select value={paper} onValueChange={(v) => onChange({ paper: v as PaperSize })}>
            <SelectTrigger id="paper-size">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="A4">A4 · 210 × 297 mm</SelectItem>
              <SelectItem value="A3">A3 · 297 × 420 mm</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="orientation">Orientation</Label>
          <Select
            value={orientation}
            onValueChange={(v) => onChange({ orientation: v as Orientation })}
          >
            <SelectTrigger id="orientation">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="landscape">Landscape</SelectItem>
              <SelectItem value="portrait">Portrait</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>Layout style</Label>
        <RadioGroup
          value={layout}
          onValueChange={(v) => onChange({ layout: v as PdfLayout })}
          className="grid grid-cols-2 gap-2"
        >
          <LayoutOption
            value="schematic"
            title="Schematic"
            description="CAD-style border, zone markers, title block"
            current={layout}
          />
          <LayoutOption
            value="presentation"
            title="Presentation"
            description="Clean header, large diagram, footer"
            current={layout}
          />
        </RadioGroup>
      </div>
    </div>
  );
}

function LayoutOption({
  value,
  title,
  description,
  current,
}: {
  value: PdfLayout;
  title: string;
  description: string;
  current: PdfLayout;
}) {
  const selected = current === value;
  return (
    <label
      htmlFor={`layout-${value}`}
      className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 transition-colors ${
        selected
          ? "border-ring bg-accent"
          : "border-border hover:border-ring/60 hover:bg-accent/40"
      }`}
    >
      <RadioGroupItem id={`layout-${value}`} value={value} className="mt-0.5" />
      <div className="grid gap-0.5">
        <span className="text-[12px] font-medium text-foreground">{title}</span>
        <span className="text-[11px] leading-tight text-muted-foreground">{description}</span>
      </div>
    </label>
  );
}
