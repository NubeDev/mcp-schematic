import { useState } from "react";
import { Cable, Link2, Palette, Tag, Trash2, Unplug } from "lucide-react";
import type { Cable as CableType, Protocol, BmsNode } from "../../types";
import { PROTOCOL_COLORS, PROTOCOL_LABELS } from "../../types";

interface Props {
  cable: CableType | undefined;
  nodes: BmsNode[];
  onDelete?: (id: string) => void;
  onUpdate?: (id: string, patch: Partial<CableType>) => void;
  /** Start reconnect flow: user picks a new port for one end of the cable. */
  onReconnect?: (cableId: string, end: "from" | "to") => void;
}

function Header({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex h-7 items-center gap-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/90">
      <span className="opacity-70">{icon}</span>
      {label}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const PROTOCOLS = Object.keys(PROTOCOL_COLORS) as Protocol[];

export function CableDetails({ cable, nodes, onDelete, onUpdate, onReconnect }: Props) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState("");

  if (!cable) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-muted-foreground">
        <Cable className="h-8 w-8 opacity-30" />
        <p>Click a cable to edit its properties</p>
      </div>
    );
  }

  const fromNode = nodes.find((n) => n.id === cable.from.nodeId);
  const toNode = nodes.find((n) => n.id === cable.to.nodeId);
  const fromPort = fromNode?.ports.find((p) => p.id === cable.from.portId);
  const toPort = toNode?.ports.find((p) => p.id === cable.to.portId);

  return (
    <div className="flex flex-col gap-0.5 py-2 text-sm">
      {/* ── Identity ─────────────────────── */}
      <Header icon={<Tag className="h-3 w-3" />} label="Cable" />

      <Row label="ID">
        <span className="block truncate text-right font-mono text-[10px] text-muted-foreground">
          {cable.id.slice(0, 8)}
        </span>
      </Row>

      {/* Label */}
      <Row label="Label">
        {editingLabel ? (
          <input
            autoFocus
            className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-right text-xs"
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={() => {
              setEditingLabel(false);
              onUpdate?.(cable.id, { label: labelDraft || undefined });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setEditingLabel(false);
            }}
          />
        ) : (
          <button
            className="w-full cursor-pointer truncate rounded px-1.5 py-0.5 text-right text-xs hover:bg-accent"
            onClick={() => {
              setLabelDraft(cable.label ?? "");
              setEditingLabel(true);
            }}
          >
            {cable.label || <span className="italic text-muted-foreground">none</span>}
          </button>
        )}
      </Row>

      {/* ── Protocol / Color ─────────────── */}
      <Header icon={<Palette className="h-3 w-3" />} label="Protocol" />

      <div className="flex flex-col gap-1 px-3 py-1">
        {PROTOCOLS.map((proto) => (
          <button
            key={proto}
            onClick={() => onUpdate?.(cable.id, { protocol: proto })}
            className={`flex items-center gap-2 rounded px-2 py-1 text-left text-xs transition-colors ${
              cable.protocol === proto
                ? "bg-accent font-medium"
                : "hover:bg-accent/50"
            }`}
          >
            <span
              className="inline-block h-3 w-3 rounded-full border"
              style={{
                backgroundColor: PROTOCOL_COLORS[proto],
                borderColor: PROTOCOL_COLORS[proto],
              }}
            />
            {PROTOCOL_LABELS[proto]}
          </button>
        ))}
      </div>

      {/* ── Endpoints ────────────────────── */}
      <Header icon={<Link2 className="h-3 w-3" />} label="Endpoints" />

      <div className="flex flex-col gap-1 px-3 py-1">
        <div className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
          <div className="min-w-0 flex-1">
            <div className="font-medium">{fromNode?.label ?? "?"}</div>
            <div className="text-[10px] text-muted-foreground">
              {fromPort?.label ?? cable.from.portId}
            </div>
          </div>
          {onReconnect && (
            <button
              className="ml-2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              title="Reconnect this end"
              onClick={() => onReconnect(cable.id, "from")}
            >
              <Unplug className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex justify-center text-muted-foreground">↓</div>

        <div className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
          <div className="min-w-0 flex-1">
            <div className="font-medium">{toNode?.label ?? "?"}</div>
            <div className="text-[10px] text-muted-foreground">
              {toPort?.label ?? cable.to.portId}
            </div>
          </div>
          {onReconnect && (
            <button
              className="ml-2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              title="Reconnect this end"
              onClick={() => onReconnect(cable.id, "to")}
            >
              <Unplug className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Actions ───────────────────────── */}
      {onDelete && (
        <div className="mt-2 px-3">
          <button
            onClick={() => onDelete(cable.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20"
          >
            <Trash2 className="h-3 w-3" /> Delete Cable
          </button>
        </div>
      )}
    </div>
  );
}
