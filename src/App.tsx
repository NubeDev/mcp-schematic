import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  PanelLeft,
  PanelRight,
  Sparkles,
  Sun,
  Moon,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Canvas } from "./components/Canvas";
import { NodeList } from "./components/panels/NodeList";
import { NodeDetails } from "./components/panels/NodeDetails";
import { CableDetails } from "./components/panels/CableDetails";
import { ZonesPanel } from "./components/panels/ZonesPanel";
import { DiagramsPanel } from "./components/panels/DiagramsPanel";
import { ExportPdfDialog } from "./components/pdf/ExportPdfDialog";
import { useDiagramApi } from "./hooks/use-diagram-api";
import {
  PROTOCOL_COLORS,
  PROTOCOL_LABELS,
  NODE_TYPE_LABEL,
  NODE_KIND_TAG,
  type BmsNode,
  type Cable,
  type ZoneLine,
  type NodeType,
  type Port,
} from "./types";
import { cn } from "./lib/utils";

/** Default ports for each node type, matching the backend component catalog. */
const DEFAULT_PORTS: Record<NodeType, Port[]> = {
  panel:      [{ id: "eth1", label: "ETH 1", side: "bottom", offset: 0.3, kind: "ethernet" }, { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.7, kind: "ethernet" }],
  switch:     [{ id: "uplink", label: "Uplink", side: "top", offset: 0.5, kind: "ethernet" }, { id: "p1", label: "Port 1", side: "bottom", offset: 0.25, kind: "ethernet" }, { id: "p2", label: "Port 2", side: "bottom", offset: 0.5, kind: "ethernet" }, { id: "p3", label: "Port 3", side: "bottom", offset: 0.75, kind: "ethernet" }],
  router:     [{ id: "wan", label: "WAN", side: "top", offset: 0.5, kind: "ethernet" }, { id: "lan1", label: "LAN 1", side: "bottom", offset: 0.3, kind: "ethernet" }, { id: "lan2", label: "LAN 2", side: "bottom", offset: 0.7, kind: "ethernet" }],
  controller: [{ id: "ip-in", label: "BACnet IP", side: "top", offset: 0.5, kind: "ethernet" }, { id: "mstp1", label: "MS/TP 1", side: "bottom", offset: 0.3, kind: "rs485" }, { id: "mstp2", label: "MS/TP 2", side: "bottom", offset: 0.7, kind: "rs485" }],
  chiller:    [{ id: "comm", label: "Comm", side: "top", offset: 0.5, kind: "rs485" }],
  ahu:        [{ id: "comm", label: "MS/TP", side: "top", offset: 0.5, kind: "rs485" }],
  vav:        [{ id: "comm", label: "MS/TP", side: "top", offset: 0.5, kind: "rs485" }],
  sensor:     [{ id: "comm", label: "Input", side: "top", offset: 0.5, kind: "io" }],
  actuator:   [{ id: "comm", label: "Output", side: "top", offset: 0.5, kind: "io" }],
  io16:       [{ id: "rs485-1", label: "RS485", side: "left", offset: 0.4, kind: "rs485" }, { id: "rs485-2", label: "RS485", side: "right", offset: 0.4, kind: "rs485" }, { id: "eth", label: "ETH", side: "left", offset: 0.55, kind: "ethernet" }],
  rc6:        [{ id: "eth1", label: "ETH 1", side: "bottom", offset: 0.2, kind: "ethernet" }, { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.4, kind: "ethernet" }, { id: "rs485-1", label: "485-1", side: "bottom", offset: 0.6, kind: "rs485" }, { id: "rs485-2", label: "485-2", side: "bottom", offset: 0.8, kind: "rs485" }, { id: "sb1", label: "SB-1", side: "top", offset: 0.3, kind: "rs485" }, { id: "sb2", label: "SB-2", side: "top", offset: 0.7, kind: "rs485" }],
  "wall-sensor":     [{ id: "comm", label: "Comm", side: "top", offset: 0.5, kind: "rs485" }],
  "wireless-sensor": [{ id: "comm", label: "Comm", side: "bottom", offset: 0.5, kind: "rs485" }],
  "ethernet-switch": [{ id: "uplink", label: "Uplink", side: "top", offset: 0.5, kind: "ethernet" }, { id: "p1", label: "Port 1", side: "bottom", offset: 0.15, kind: "ethernet" }, { id: "p2", label: "Port 2", side: "bottom", offset: 0.35, kind: "ethernet" }, { id: "p3", label: "Port 3", side: "bottom", offset: 0.55, kind: "ethernet" }, { id: "p4", label: "Port 4", side: "bottom", offset: 0.75, kind: "ethernet" }],
  "server":          [{ id: "eth1", label: "ETH 1", side: "bottom", offset: 0.3, kind: "ethernet" }, { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.7, kind: "ethernet" }],
};

let _addCounter = 0;

function ChromeButton({
  active,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors",
        active
          ? "bg-accent text-foreground"
          : "hover:bg-accent/60 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function ProtocolLegend() {
  return (
    <div className="flex items-center gap-3">
      {(Object.keys(PROTOCOL_COLORS) as Cable["protocol"][]).map((proto) => {
        const dashed = proto === "modbus" || proto === "lonworks";
        return (
          <div key={proto} className="flex items-center gap-1.5">
            <svg width={18} height={2} aria-hidden>
              <line
                x1={0}
                y1={1}
                x2={18}
                y2={1}
                stroke={PROTOCOL_COLORS[proto]}
                strokeWidth={2}
                strokeDasharray={dashed ? "4,2" : undefined}
              />
            </svg>
            <span className="text-[11px] text-muted-foreground">
              {PROTOCOL_LABELS[proto]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  const { diagramId: urlDiagramId } = useParams<{ diagramId?: string }>();
  const navigate = useNavigate();

  const {
    diagram,
    diagrams,
    connected,
    createDiagram,
    switchDiagram,
    deleteDiagram,
    renameDiagram,
    updateNodePosition,
    updateNode,
    updateZoneLines,
    addNode,
    deleteNode,
    addCable,
    deleteCable,
    updateCable,
  } = useDiagramApi(urlDiagramId);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedCableId, setSelectedCableId] = useState<string | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [dark, setDark] = useState(true);

  const nodes: BmsNode[] = diagram?.nodes ?? [];
  const cables: Cable[] = diagram?.cables ?? [];
  const zoneLines: ZoneLine[] = diagram?.zoneLines ?? [];
  const activeId = diagram?.id ?? null;

  // Helper: single selected ID (for properties panel etc.)
  const selectedId = selectedIds.size === 1 ? [...selectedIds][0] : null;

  // Sync active diagram → URL when the hook loads a diagram that differs from the URL
  // (e.g. landing on "/" with no param, or backend has a different active diagram)
  useEffect(() => {
    if (activeId && activeId !== urlDiagramId) {
      navigate(`/${encodeURIComponent(activeId)}`, { replace: true });
    }
  }, [activeId, urlDiagramId, navigate]);

  // Wrap switchDiagram to also update URL
  const handleSwitchDiagram = useCallback(async (id: string) => {
    await switchDiagram(id);
    navigate(`/${encodeURIComponent(id)}`, { replace: true });
  }, [switchDiagram, navigate]);

  // Wrap createDiagram to navigate to the new diagram
  const handleCreateDiagram = useCallback(async (name: string) => {
    const meta = await createDiagram(name);
    if (meta) navigate(`/${encodeURIComponent(meta.id)}`, { replace: true });
    return meta;
  }, [createDiagram, navigate]);

  // Wrap deleteDiagram to go to root if active was deleted
  const handleDeleteDiagram = useCallback(async (id: string) => {
    await deleteDiagram(id);
    if (id === activeId) navigate("/", { replace: true });
  }, [deleteDiagram, activeId, navigate]);

  // Clear selection when diagram changes
  useEffect(() => { setSelectedIds(new Set()); setSelectedZoneId(null); }, [activeId]);

  const selectedNode = nodes.find((n) => n.id === selectedId);
  const selectedCable = cables.find((c) => c.id === selectedCableId);
  /** When set, user is picking a new port to reconnect one end of a cable. */
  const [reconnecting, setReconnecting] = useState<{ cableId: string; end: "from" | "to" } | null>(null);

  return (
    <div className={cn(dark && "dark", "h-full w-full")}>
      <div className="flex h-full w-full flex-col bg-background text-foreground">
        {/* Header */}
        <header className="flex h-10 shrink-0 items-center gap-2 border-b border-border/60 bg-card/40 px-2">
          <div className="flex items-center gap-2 pl-1 pr-2">
            <div
              aria-hidden
              className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground text-background"
            >
              <Sparkles size={13} strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold">BMS Diagrams</div>
              <div className="text-[10px] text-muted-foreground">
                Network topology
              </div>
            </div>
          </div>

          <div className="mx-2 h-5 w-px bg-border/60" />

          <ChromeButton
            title={leftOpen ? "Hide equipment list" : "Show equipment list"}
            active={leftOpen}
            onClick={() => setLeftOpen((v) => !v)}
          >
            <PanelLeft size={15} strokeWidth={1.75} />
          </ChromeButton>
          <ChromeButton
            title={rightOpen ? "Hide properties" : "Show properties"}
            active={rightOpen}
            onClick={() => setRightOpen((v) => !v)}
          >
            <PanelRight size={15} strokeWidth={1.75} />
          </ChromeButton>

          <div className="ml-auto flex items-center gap-1">
            <span
              title={connected ? "Connected to backend" : "Backend offline"}
              className={cn("mr-1 flex items-center gap-1 text-[11px]", connected ? "text-green-500" : "text-muted-foreground")}
            >
              {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
            </span>
            <ExportPdfDialog
              nodes={nodes}
              cables={cables}
              zoneLines={zoneLines}
            />
            <ChromeButton
              title={dark ? "Light theme" : "Dark theme"}
              onClick={() => setDark((v) => !v)}
            >
              {dark ? (
                <Sun size={15} strokeWidth={1.75} />
              ) : (
                <Moon size={15} strokeWidth={1.75} />
              )}
            </ChromeButton>
          </div>
        </header>

        {/* Body */}
        <div className="flex min-h-0 flex-1">
          {leftOpen && (
            <aside className="flex w-[240px] shrink-0 flex-col border-r border-border/60 bg-sidebar text-sidebar-foreground">
              <DiagramsPanel
                diagrams={diagrams}
                activeId={activeId}
                onSwitch={handleSwitchDiagram}
                onCreate={handleCreateDiagram}
                onRename={renameDiagram}
                onDelete={handleDeleteDiagram}
              />
              <NodeList
                nodes={nodes}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedIds(new Set([id]));
                  setSelectedZoneId(null);
                }}
                onAddNode={(type) => {
                  _addCounter++;
                  const tag = `${NODE_KIND_TAG[type]}-NEW-${_addCounter}`;
                  addNode({
                    type,
                    label: `New ${NODE_TYPE_LABEL[type]}`,
                    tag,
                    model: "",
                    address: "",
                    status: "offline" as const,
                    x: 200 + (_addCounter % 5) * 60,
                    y: 200 + Math.floor(_addCounter / 5) * 60,
                    ports: DEFAULT_PORTS[type].map((p) => ({ ...p, id: `${tag}-${p.id}` })),
                  } as Omit<BmsNode, "id">);
                }}
              />
              <ZonesPanel
                zones={zoneLines}
                selectedId={selectedZoneId}
                onSelect={(id) => {
                  setSelectedZoneId(id);
                  if (id) setSelectedIds(new Set());
                }}
                onChange={updateZoneLines}
              />
            </aside>
          )}

          <main className="relative flex min-w-0 flex-1">
            {activeId ? (
              <Canvas
                key={activeId}
                selectedIds={selectedIds}
                onSelect={(id) => setSelectedIds(id ? new Set([id]) : new Set())}
                onToggleSelect={(id) => setSelectedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id); else next.add(id);
                  return next;
                })}
                onSelectAll={() => setSelectedIds(new Set(nodes.map((n) => n.id)))}
                onDeleteSelected={async () => {
                  const ids = [...selectedIds];
                  const cablesToDelete = cables.filter((c) =>
                    selectedIds.has(c.from.nodeId) || selectedIds.has(c.to.nodeId)
                  );
                  for (const c of cablesToDelete) await deleteCable(c.id);
                  for (const id of ids) await deleteNode(id);
                  setSelectedIds(new Set());
                }}
                initialNodes={nodes}
                cables={cables}
                dark={dark}
                zoneLines={zoneLines}
                onZonesChange={updateZoneLines}
                selectedZoneId={selectedZoneId}
                onSelectZone={setSelectedZoneId}
                onNodeDragEnd={updateNodePosition}
                onAddCable={(from, to) => addCable({ from, to, protocol: "bacnet-ip" })}
                onDeleteCable={deleteCable}
                onUpdateCableWaypoints={(id, waypoints) => updateCable(id, { waypoints })}
                selectedCableId={selectedCableId}
                onSelectCable={setSelectedCableId}
                reconnecting={reconnecting}
                onReconnectPort={async (cableId, end, nodeId, portId) => {
                  if (nodeId && portId) {
                    await updateCable(cableId, { [end]: { nodeId, portId } });
                  }
                  setReconnecting(null);
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Connecting…
              </div>
            )}
          </main>

          {rightOpen && (
            <aside className="flex w-[280px] shrink-0 flex-col border-l border-border/60 bg-sidebar text-sidebar-foreground">
              {selectedCable ? (
                <CableDetails
                  cable={selectedCable}
                  nodes={nodes}
                  onDelete={(id) => {
                    deleteCable(id);
                    setSelectedCableId(null);
                  }}
                  onUpdate={updateCable}
                  onReconnect={(cableId, end) => {
                    setReconnecting({ cableId, end });
                  }}
                />
              ) : (
                <NodeDetails
                  node={selectedNode}
                  cables={cables}
                  nodes={nodes}
                  onDelete={(id) => { console.log("[App] Delete node", id); deleteNode(id); setSelectedIds(new Set()); }}
                  onUpdate={updateNode}
                  onSelectCable={(id) => { setSelectedCableId(id); setSelectedIds(new Set()); }}
                />
              )}
            </aside>
          )}
        </div>

        {/* Status bar */}
        <footer className="flex h-7 shrink-0 items-center justify-between gap-3 border-t border-border/60 bg-card/40 px-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              {nodes.length} nodes · {cables.length} cables
            </span>
            {selectedIds.size > 1 && (
              <>
                <span className="opacity-50">·</span>
                <span className="text-foreground/80">
                  {selectedIds.size} selected
                </span>
              </>
            )}
            {selectedNode && (
              <>
                <span className="opacity-50">·</span>
                <span className="font-mono text-foreground/80">
                  {selectedNode.id}
                </span>
              </>
            )}
          </div>
          <ProtocolLegend />
        </footer>
      </div>
    </div>
  );
}
