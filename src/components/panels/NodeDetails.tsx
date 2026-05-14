import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Inbox,
  Network,
  Tag,
  Wrench,
  Activity,
} from "lucide-react";
import type { BmsNode, Port, DevicePoint, Side } from "../../types";
import {
  NODE_TYPE_LABEL,
  NODE_KIND_TAG,
  STATUS_COLOR,
  STATUS_LABEL,
} from "../../types";

interface Props {
  node: BmsNode | undefined;
}

const SIDE_ICON: Record<Side, typeof ArrowUp> = {
  top:    ArrowUp,
  bottom: ArrowDown,
  left:   ArrowLeft,
  right:  ArrowRight,
};

const PORT_KIND_LABEL = {
  ethernet: "RJ45",
  rs485:    "RS-485",
  io:       "I/O",
  fiber:    "SFP",
} as const;

function Header({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex h-7 items-center gap-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/90">
      <span className="opacity-70">{icon}</span>
      {label}
    </div>
  );
}

function Field({
  label,
  value,
  mono = true,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-baseline gap-3 py-[3px] text-[12px]">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`min-w-0 truncate ${mono ? "font-mono text-[11.5px]" : ""} text-foreground/90`}
      >
        {value}
      </span>
    </div>
  );
}

function StatusPill({ node }: { node: BmsNode }) {
  const color = STATUS_COLOR[node.status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
      style={{
        color,
        borderColor: `${color}66`,
        backgroundColor: `${color}1a`,
      }}
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {STATUS_LABEL[node.status]}
    </span>
  );
}

function PortRow({ port }: { port: Port }) {
  const Icon = SIDE_ICON[port.side];
  return (
    <li className="grid grid-cols-[14px_1fr_auto_auto] items-center gap-2 px-1 py-[3px] text-[12px]">
      <Icon
        size={11}
        strokeWidth={1.75}
        className="shrink-0 text-muted-foreground"
      />
      <span className="truncate font-mono text-[11.5px] text-foreground/90">
        {port.label}
      </span>
      <span className="shrink-0 rounded-sm border border-border px-1 py-px text-[9.5px] font-mono uppercase text-muted-foreground">
        {PORT_KIND_LABEL[port.kind]}
      </span>
      <span className="shrink-0 font-mono text-[10px] uppercase text-muted-foreground/70">
        {port.side[0]}
      </span>
    </li>
  );
}

function PointRow({ p }: { p: DevicePoint }) {
  return (
    <li className="grid grid-cols-[58px_1fr_auto] items-baseline gap-2 px-1 py-[3px] text-[12px]">
      <span className="font-mono text-[10.5px] uppercase text-muted-foreground">
        {p.ref}
      </span>
      <span className="truncate text-foreground/85">{p.name}</span>
      <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-foreground">
        {p.value ?? "—"}
        {p.units && (
          <span className="ml-0.5 text-muted-foreground"> {p.units}</span>
        )}
      </span>
    </li>
  );
}

export function NodeDetails({ node }: Props) {
  if (!node) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-9 shrink-0 items-center border-b border-border/60 px-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Properties
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <Inbox
            size={20}
            strokeWidth={1.5}
            className="text-muted-foreground/60"
          />
          <p className="text-[12px] text-muted-foreground">
            Select equipment on the canvas to inspect its
            <br />
            tag, network, and live points.
          </p>
        </div>
      </div>
    );
  }

  const points = node.points ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Panel header */}
      <div className="flex h-9 shrink-0 items-center border-b border-border/60 px-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Properties
        </span>
      </div>

      {/* Identity block */}
      <div className="border-b border-border/60 px-3 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground">
            {node.tag}
          </div>
          <span className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {NODE_KIND_TAG[node.type]}
          </span>
        </div>
        <div className="mt-0.5 truncate text-[14px] font-semibold leading-tight text-foreground">
          {node.label}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <StatusPill node={node} />
          <span className="truncate text-[11px] text-muted-foreground">
            {NODE_TYPE_LABEL[node.type]}
          </span>
        </div>
      </div>

      {/* Sections */}
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <Header icon={<Tag size={11} strokeWidth={1.75} />} label="Identity" />
        <div className="px-3 pb-3">
          <Field label="Tag" value={node.tag} />
          <Field label="Model" value={node.model} mono={false} />
          <Field label="Type" value={NODE_TYPE_LABEL[node.type]} mono={false} />
          <Field label="ID" value={node.id} />
        </div>

        <div className="border-t border-border/60" />
        <Header
          icon={<Network size={11} strokeWidth={1.75} />}
          label="Network"
        />
        <div className="px-3 pb-3">
          <Field label="Address" value={node.address} />
          <Field
            label="Position"
            value={`${Math.round(node.x)}, ${Math.round(node.y)}`}
          />
        </div>

        <div className="border-t border-border/60" />
        <Header
          icon={<Wrench size={11} strokeWidth={1.75} />}
          label={`Ports · ${node.ports.length}`}
        />
        <div className="px-3 pb-3">
          <ul className="-mx-1">
            {node.ports.map((port) => (
              <PortRow key={port.id} port={port} />
            ))}
          </ul>
        </div>

        {points.length > 0 && (
          <>
            <div className="border-t border-border/60" />
            <Header
              icon={<Activity size={11} strokeWidth={1.75} />}
              label={`Points · ${points.length}`}
            />
            <div className="px-3 pb-4">
              <ul className="-mx-1">
                {points.map((p) => (
                  <PointRow key={p.ref} p={p} />
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
