import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { TitleBlockInfo } from "@/lib/pdf/paper";

interface Props {
  value: TitleBlockInfo;
  onChange: (patch: Partial<TitleBlockInfo>) => void;
  /** When false the title-block-only fields are dimmed (presentation layout still uses some). */
  schematic: boolean;
}

export function TitleBlockForm({ value, onChange, schematic }: Props) {
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Project" id="tb-project">
          <Input
            id="tb-project"
            value={value.project}
            onChange={(e) => onChange({ project: e.target.value })}
            placeholder="Project name"
          />
        </Field>
        <Field label="Drawing title" id="tb-drawing">
          <Input
            id="tb-drawing"
            value={value.drawing}
            onChange={(e) => onChange({ drawing: e.target.value })}
            placeholder="e.g. Network Topology"
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Drawing No." id="tb-no">
          <Input
            id="tb-no"
            value={value.drawingNo}
            onChange={(e) => onChange({ drawingNo: e.target.value })}
          />
        </Field>
        <Field label="Revision" id="tb-rev">
          <Input
            id="tb-rev"
            value={value.revision}
            onChange={(e) => onChange({ revision: e.target.value })}
          />
        </Field>
        <Field label="Date" id="tb-date">
          <Input
            id="tb-date"
            type="date"
            value={value.date}
            onChange={(e) => onChange({ date: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Drawn by" id="tb-by">
          <Input
            id="tb-by"
            value={value.drawnBy}
            onChange={(e) => onChange({ drawnBy: e.target.value })}
            placeholder="Initials"
          />
        </Field>
        <Field label={schematic ? "Scale" : "Scale (info only)"} id="tb-scale">
          <Input
            id="tb-scale"
            value={value.scale}
            onChange={(e) => onChange({ scale: e.target.value })}
            placeholder="NTS"
            disabled={!schematic}
          />
        </Field>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
