import { useMemo, useState } from "react";
import {
  Cpu,
  Server,
  Router as RouterIcon,
  Network,
  Thermometer,
  ThermometerSun,
  Settings2,
  Snowflake,
  Wind,
  Gauge,
  Search,
  ChevronRight,
  Plus,
  Cable,
  HardDrive,
  Radio,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { BmsNode, NodeType } from "../../types";
import { NODE_TYPE_LABEL, STATUS_COLOR } from "../../types";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<NodeType, LucideIcon> = {
  controller:        Cpu,
  panel:             Server,
  switch:            Network,
  router:            RouterIcon,
  sensor:            Thermometer,
  actuator:          Settings2,
  chiller:           Snowflake,
  ahu:               Wind,
  vav:               Gauge,
  io16:              Cpu,
  rc6:               Cpu,
  "wall-sensor":     ThermometerSun,
  "wireless-sensor": Radio,
  "ethernet-switch": Cable,
  "server":          HardDrive,
};

interface Props {
  nodes: BmsNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAddNode?: (type: NodeType) => void;
}

/** Group nodes by type — keeps the list scannable as the diagram grows. */
function group(nodes: BmsNode[]): Array<[NodeType, BmsNode[]]> {
  const order: NodeType[] = [
    "panel", "switch", "router", "controller",
    "ahu", "vav", "chiller",
    "sensor", "actuator", "io16", "rc6",
    "wall-sensor", "wireless-sensor", "ethernet-switch", "server",
  ];
  const map = new Map<NodeType, BmsNode[]>();
  for (const n of nodes) {
    const list = map.get(n.type) ?? [];
    list.push(n);
    map.set(n.type, list);
  }
  return order.filter((t) => map.has(t)).map((t) => [t, map.get(t)!]);
}

export function NodeList({ nodes, selectedId, onSelect, onAddNode }: Props) {
  const [query, setQuery] = useState("");
  const [showAddMenu, setShowAddMenu] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter(
      (n) => n.label.toLowerCase().includes(q) || n.type.includes(q),
    );
  }, [nodes, query]);

  const groups = useMemo(() => group(filtered), [filtered]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Section header */}
      <div className="flex h-9 shrink-0 items-center justify-between px-3">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Equipment
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] tabular-nums text-muted-foreground/70">
            {filtered.length}
          </span>
          {onAddNode && (
            <div className="relative">
              <button
                type="button"
                title="Add equipment"
                onClick={() => setShowAddMenu((v) => !v)}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <Plus size={14} />
              </button>
              {showAddMenu && (
                <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-md border border-border bg-popover py-1 shadow-lg">
                  {([
                    "panel", "switch", "router", "controller",
                    "ahu", "vav", "chiller", "sensor", "actuator", "io16", "rc6",
                    "wall-sensor", "wireless-sensor", "ethernet-switch", "server",
                  ] as NodeType[]).map((t) => {
                    const Icon = TYPE_ICONS[t];
                    return (
                      <button
                        key={t}
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-[12px] text-popover-foreground hover:bg-accent"
                        onClick={() => { onAddNode(t); setShowAddMenu(false); }}
                      >
                        <Icon size={13} strokeWidth={1.75} className="text-muted-foreground" />
                        {NODE_TYPE_LABEL[t]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="px-2 pb-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground/70"
            size={13}
            strokeWidth={1.75}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="h-7 w-full rounded-md border border-border bg-background pl-7 pr-2 text-[12px] text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-ring/60 focus:ring-1 focus:ring-ring/30"
          />
        </div>
      </div>

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {groups.map(([type, items]) => {
          const Icon = TYPE_ICONS[type];
          return (
            <div key={type} className="pb-1">
              <div className="flex h-6 items-center gap-1 px-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
                <ChevronRight size={10} strokeWidth={2} className="opacity-60" />
                {NODE_TYPE_LABEL[type]}
                <span className="ml-auto tabular-nums opacity-60">
                  {items.length}
                </span>
              </div>
              <ul>
                {items.map((node) => {
                  const isSelected = selectedId === node.id;
                  const dot = STATUS_COLOR[node.status];
                  return (
                    <li key={node.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(node.id)}
                        className={cn(
                          "group grid w-full grid-cols-[12px_14px_1fr_auto] items-center gap-2 px-3 py-1 text-left text-[13px] transition-colors",
                          isSelected
                            ? "bg-accent text-foreground"
                            : "text-foreground/80 hover:bg-accent/50",
                        )}
                      >
                        <span
                          aria-hidden
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: dot }}
                        />
                        <Icon
                          size={14}
                          strokeWidth={1.75}
                          className={cn(
                            "shrink-0",
                            isSelected
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                        />
                        <span className="min-w-0 truncate">
                          <span className="font-mono text-[10.5px] text-muted-foreground">
                            {node.tag}
                          </span>
                          <span className="ml-1.5">{node.label}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground/70">
                          {node.ports.length}p
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {groups.length === 0 && (
          <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">
            No matching equipment
          </div>
        )}
      </div>
    </div>
  );
}
