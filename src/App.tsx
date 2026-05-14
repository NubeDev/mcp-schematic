import { useState, useEffect } from "react";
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
import { ZonesPanel } from "./components/panels/ZonesPanel";
import { DiagramsPanel } from "./components/panels/DiagramsPanel";
import { ExportPdfDialog } from "./components/pdf/ExportPdfDialog";
import { useDiagramApi } from "./hooks/use-diagram-api";
import {
  PROTOCOL_COLORS,
  PROTOCOL_LABELS,
  type BmsNode,
  type Cable,
  type ZoneLine,
} from "./types";
import { cn } from "./lib/utils";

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
  const {
    diagram,
    diagrams,
    connected,
    createDiagram,
    switchDiagram,
    deleteDiagram,
    renameDiagram,
    updateNodePosition,
    refresh,
  } = useDiagramApi();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [dark, setDark] = useState(true);

  const nodes: BmsNode[] = diagram?.nodes ?? [];
  const cables: Cable[] = diagram?.cables ?? [];
  const zoneLines: ZoneLine[] = diagram?.zoneLines ?? [];
  const activeId = diagram?.id ?? null;

  // Clear selection when diagram changes
  useEffect(() => { setSelectedId(null); setSelectedZoneId(null); }, [activeId]);

  const selectedNode = nodes.find((n) => n.id === selectedId);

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
                onSwitch={switchDiagram}
                onCreate={createDiagram}
                onRename={renameDiagram}
                onDelete={deleteDiagram}
              />
              <NodeList
                nodes={nodes}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedId(id);
                  setSelectedZoneId(null);
                }}
              />
              <ZonesPanel
                zones={zoneLines}
                selectedId={selectedZoneId}
                onSelect={(id) => {
                  setSelectedZoneId(id);
                  if (id) setSelectedId(null);
                }}
                onChange={() => { /* zones persisted via API polling */ }}
              />
            </aside>
          )}

          <main className="relative flex min-w-0 flex-1">
            <Canvas
              selectedId={selectedId}
              onSelect={setSelectedId}
              initialNodes={nodes}
              cables={cables}
              dark={dark}
              zoneLines={zoneLines}
              onZonesChange={() => { /* zones persisted via API polling */ }}
              selectedZoneId={selectedZoneId}
              onSelectZone={setSelectedZoneId}
            />
          </main>

          {rightOpen && (
            <aside className="flex w-[280px] shrink-0 flex-col border-l border-border/60 bg-sidebar text-sidebar-foreground">
              <NodeDetails node={selectedNode} />
            </aside>
          )}
        </div>

        {/* Status bar */}
        <footer className="flex h-7 shrink-0 items-center justify-between gap-3 border-t border-border/60 bg-card/40 px-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              {nodes.length} nodes · {cables.length} cables
            </span>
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
