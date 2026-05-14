import { useState, useRef, useEffect } from "react";
import { Plus, Trash2, Pencil, Check, X, Network } from "lucide-react";
import type { DiagramMeta } from "../../types";
import { cn } from "@/lib/utils";

interface Props {
  diagrams: DiagramMeta[];
  activeId: string | null;
  onSwitch: (id: string) => void;
  onCreate: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

function EditableRow({
  meta,
  isActive,
  onSwitch,
  onRename,
  onDelete,
}: {
  meta: DiagramMeta;
  isActive: boolean;
  onSwitch: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(meta.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function commit() {
    const trimmed = value.trim();
    if (trimmed && trimmed !== meta.name) onRename(trimmed);
    else setValue(meta.name);
    setEditing(false);
  }

  function cancel() {
    setValue(meta.name);
    setEditing(false);
  }

  return (
    <div
      className={cn(
        "group flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] transition-colors",
        isActive
          ? "bg-accent text-foreground"
          : "text-sidebar-foreground hover:bg-accent/50 cursor-pointer",
      )}
      onClick={() => { if (!editing) onSwitch(); }}
    >
      <Network
        size={13}
        strokeWidth={1.75}
        className="shrink-0 text-muted-foreground"
      />

      {editing ? (
        <>
          <input
            ref={inputRef}
            className="min-w-0 flex-1 bg-transparent outline-none"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") cancel();
            }}
            onBlur={commit}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="ml-auto shrink-0 rounded p-0.5 hover:text-foreground"
            onMouseDown={(e) => { e.preventDefault(); commit(); }}
          >
            <Check size={12} />
          </button>
          <button
            type="button"
            className="shrink-0 rounded p-0.5 hover:text-foreground"
            onMouseDown={(e) => { e.preventDefault(); cancel(); }}
          >
            <X size={12} />
          </button>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate">{meta.name}</span>
          <div className="ml-auto hidden shrink-0 items-center gap-0.5 group-hover:flex">
            <button
              type="button"
              title="Rename"
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
              onClick={(e) => { e.stopPropagation(); setEditing(true); }}
            >
              <Pencil size={11} />
            </button>
            <button
              type="button"
              title="Delete"
              className="rounded p-0.5 text-muted-foreground hover:text-destructive"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
            >
              <Trash2 size={11} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function DiagramsPanel({
  diagrams,
  activeId,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
}: Props) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const newInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (creating) newInputRef.current?.focus();
  }, [creating]);

  function commitNew() {
    const trimmed = newName.trim();
    if (trimmed) onCreate(trimmed);
    setNewName("");
    setCreating(false);
  }

  function cancelNew() {
    setNewName("");
    setCreating(false);
  }

  return (
    <div className="flex flex-col border-b border-border/60">
      <div className="flex h-9 shrink-0 items-center justify-between px-3">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Diagrams
        </span>
        <button
          type="button"
          title="New diagram"
          onClick={() => setCreating(true)}
          className="rounded p-0.5 text-muted-foreground hover:text-foreground"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex flex-col gap-0.5 px-2 pb-2">
        {diagrams.map((d) => (
          <EditableRow
            key={d.id}
            meta={d}
            isActive={d.id === activeId}
            onSwitch={() => onSwitch(d.id)}
            onRename={(name) => onRename(d.id, name)}
            onDelete={() => onDelete(d.id)}
          />
        ))}

        {creating && (
          <div className="flex h-8 items-center gap-1.5 rounded-md bg-accent px-2 text-[12.5px]">
            <Network size={13} strokeWidth={1.75} className="shrink-0 text-muted-foreground" />
            <input
              ref={newInputRef}
              className="min-w-0 flex-1 bg-transparent outline-none"
              placeholder="Diagram name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitNew();
                if (e.key === "Escape") cancelNew();
              }}
              onBlur={cancelNew}
            />
            <button
              type="button"
              className="ml-auto shrink-0 rounded p-0.5 hover:text-foreground"
              onMouseDown={(e) => { e.preventDefault(); commitNew(); }}
            >
              <Check size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
