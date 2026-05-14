import { useState } from "react";
import {
  ChevronDown,
  Layers,
  MoveHorizontal,
  MoveVertical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { ZoneLine, ZoneStyle } from "../../types";
import { ZONE_DEFAULT_COLOR } from "../../types";
import { cn } from "@/lib/utils";

interface Props {
  zones: ZoneLine[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (zones: ZoneLine[]) => void;
}

const STYLE_OPTIONS: ZoneStyle[] = ["dashed", "dotted", "solid"];

const STYLE_PREVIEW: Record<ZoneStyle, string> = {
  solid:  "8 0",
  dashed: "5 3",
  dotted: "1.5 3",
};

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `zone-${crypto.randomUUID().slice(0, 8)}`;
  }
  // Fallback: timestamp-based — never reached in modern browsers but keeps types safe.
  return `zone-${Date.now().toString(36)}`;
}

/** Returns the next default Y/X for an added zone so they stack rather than overlap. */
function nextPosition(zones: ZoneLine[], orientation: "horizontal" | "vertical"): number {
  const peers = zones.filter((z) => z.orientation === orientation);
  if (peers.length === 0) return orientation === "horizontal" ? 200 : 400;
  const max = Math.max(...peers.map((z) => z.position));
  return max + 120;
}

/**
 * Sidebar section for managing zone guidelines (e.g. building floors).
 * Provides add/edit/delete plus inline label editing and style/color tweaks.
 */
export function ZonesPanel({ zones, selectedId, onSelect, onChange }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");

  const addZone = (orientation: "horizontal" | "vertical") => {
    const id = generateId();
    const zone: ZoneLine = {
      id,
      orientation,
      position: nextPosition(zones, orientation),
      label: orientation === "horizontal" ? "New Level" : "New Section",
      style: "dashed",
      color: ZONE_DEFAULT_COLOR,
    };
    onChange([...zones, zone]);
    onSelect(id);
  };

  const updateZone = (id: string, patch: Partial<ZoneLine>) => {
    onChange(zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  };

  const removeZone = (id: string) => {
    onChange(zones.filter((z) => z.id !== id));
    if (selectedId === id) onSelect(null);
  };

  const beginEdit = (zone: ZoneLine) => {
    setEditingId(zone.id);
    setDraftLabel(zone.label ?? "");
  };

  const commitEdit = () => {
    if (editingId) updateZone(editingId, { label: draftLabel.trim() || undefined });
    setEditingId(null);
  };

  return (
    <div className="border-t border-border/60">
      {/* Section header */}
      <div className="flex h-9 shrink-0 items-center justify-between px-3">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Layers size={11} strokeWidth={1.75} />
          Zones
        </span>
        <span className="text-[11px] tabular-nums text-muted-foreground/70">
          {zones.length}
        </span>
      </div>

      {/* Add buttons */}
      <div className="flex gap-1 px-2 pb-2">
        <button
          type="button"
          onClick={() => addZone("horizontal")}
          title="Add horizontal zone (floor / level)"
          className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-background text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoveHorizontal size={12} strokeWidth={1.75} />
          Floor
        </button>
        <button
          type="button"
          onClick={() => addZone("vertical")}
          title="Add vertical zone (section / wing)"
          className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-background text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoveVertical size={12} strokeWidth={1.75} />
          Section
        </button>
      </div>

      {/* List */}
      {zones.length === 0 ? (
        <div className="px-3 pb-3 text-[11px] text-muted-foreground/70">
          No zones yet. Add a floor or section to group equipment visually.
        </div>
      ) : (
        <ul className="px-1 pb-2">
          {zones.map((zone) => {
            const active = selectedId === zone.id;
            const editing = editingId === zone.id;
            return (
              <li key={zone.id}>
                <div
                  className={cn(
                    "group flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px]",
                    active
                      ? "bg-accent text-foreground"
                      : "hover:bg-accent/60 hover:text-foreground",
                  )}
                  onClick={() => onSelect(zone.id)}
                >
                  {/* Style swatch */}
                  <svg
                    width={18}
                    height={10}
                    aria-hidden
                    className="shrink-0"
                  >
                    {zone.orientation === "horizontal" ? (
                      <line
                        x1={1}
                        y1={5}
                        x2={17}
                        y2={5}
                        stroke={zone.color ?? ZONE_DEFAULT_COLOR}
                        strokeWidth={1.5}
                        strokeDasharray={STYLE_PREVIEW[zone.style ?? "dashed"]}
                      />
                    ) : (
                      <line
                        x1={9}
                        y1={1}
                        x2={9}
                        y2={9}
                        stroke={zone.color ?? ZONE_DEFAULT_COLOR}
                        strokeWidth={1.5}
                        strokeDasharray={STYLE_PREVIEW[zone.style ?? "dashed"]}
                      />
                    )}
                  </svg>

                  {/* Label / editor */}
                  {editing ? (
                    <input
                      autoFocus
                      value={draftLabel}
                      onChange={(e) => setDraftLabel(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEdit();
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="h-5 min-w-0 flex-1 rounded border border-border bg-background px-1 text-[12px] text-foreground outline-none focus:border-ring/60 focus:ring-1 focus:ring-ring/30"
                    />
                  ) : (
                    <span
                      className="min-w-0 flex-1 truncate"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        beginEdit(zone);
                      }}
                    >
                      {zone.label || (
                        <span className="text-muted-foreground/70">Untitled</span>
                      )}
                    </span>
                  )}

                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground/70">
                    {Math.round(zone.position)}
                  </span>

                  {!editing && (
                    <>
                      <button
                        type="button"
                        title="Rename"
                        onClick={(e) => {
                          e.stopPropagation();
                          beginEdit(zone);
                        }}
                        className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground group-hover:opacity-100"
                      >
                        <Pencil size={11} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        title="Delete zone"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeZone(zone.id);
                        }}
                        className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/15 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 size={11} strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                </div>

                {/* Inline style/color row when active */}
                {active && (
                  <div className="ml-6 flex items-center gap-1.5 px-2 pb-2 pt-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                      Style
                    </span>
                    <div className="relative">
                      <select
                        value={zone.style ?? "dashed"}
                        onChange={(e) =>
                          updateZone(zone.id, { style: e.target.value as ZoneStyle })
                        }
                        onClick={(e) => e.stopPropagation()}
                        className="h-6 appearance-none rounded border border-border bg-background pl-2 pr-5 text-[11px] text-foreground outline-none focus:border-ring/60"
                      >
                        {STYLE_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={10}
                        strokeWidth={2}
                        className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                      W
                    </span>
                    <input
                      type="number"
                      aria-label="Stroke width"
                      min={0.5}
                      max={8}
                      step={0.5}
                      value={zone.strokeWidth ?? 1}
                      onChange={(e) =>
                        updateZone(zone.id, { strokeWidth: parseFloat(e.target.value) || 1 })
                      }
                      onClick={(e) => e.stopPropagation()}
                      className="h-6 w-12 rounded border border-border bg-background px-1 text-[11px] text-foreground outline-none focus:border-ring/60"
                    />
                    <input
                      type="color"
                      aria-label="Zone color"
                      value={zone.color ?? ZONE_DEFAULT_COLOR}
                      onChange={(e) => updateZone(zone.id, { color: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      className="h-6 w-7 cursor-pointer rounded border border-border bg-background"
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Small icon-only button for the toolbar (not used here but exported for callers). */
export function ZoneAddButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Add zone"
      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <Plus size={14} strokeWidth={1.75} />
    </button>
  );
}
