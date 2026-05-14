import { Group, Rect, Text, Line, Circle } from "react-konva";
import type Konva from "konva";
import type { BmsNode, Port } from "../types";
import { STATUS_COLOR } from "../types";

interface Props {
  node: BmsNode;
  selected: boolean;
  dark: boolean;
  onSelect: (id: string) => void;
  onCtrlSelect?: (id: string) => void;
  onDragMove: (id: string, x: number, y: number) => void;
  onDragEnd?: (id: string, x: number, y: number) => void;
  onPortClick?: (nodeId: string, portId: string) => void;
  portClickable?: boolean;
}

/* ── Size ───────────────────────────────────────────── */
const W = 250;
const H = 280;
const R = 6;

/* ── Colours ────────────────────────────────────────── */
const BODY = "#f3f0e8";
const BODY_EDGE = "#cfc8bb";
const PANEL = "#d9d7d1";
const PANEL_EDGE = "#b8b2a7";

const BLACK = "#111111";
const BLUE = "#2d7fc4";
const GREEN = "#79b97d";
const GREEN_DARK = "#2f6d47";
const ORANGE = "#c9833d";
const PURPLE = "#8b6ab3";
const TEAL = "#2ca6a1";
const INK = "#4b5563";
const SLOT = "#0f172a";

/* ── Helpers ────────────────────────────────────────── */
function Screw({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <Group x={x} y={y}>
      <Circle radius={r} fill="#8b8578" stroke="#433f39" strokeWidth={1} />
      <Line points={[-r + 2, -r + 2, r - 2, r - 2]} stroke="#4a433a" strokeWidth={1.2} />
    </Group>
  );
}

function SideSlots({ x }: { x: number }) {
  return (
    <Group x={x}>
      {[24, 40, 56, 210, 226, 242].map((y) => (
        <Rect key={y} x={0} y={y} width={9} height={6} fill={SLOT} cornerRadius={3} />
      ))}
    </Group>
  );
}

function TerminalBlock({
  x,
  y,
  w,
  h,
  color,
  screws,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  screws: number;
}) {
  const spacing = w / screws;
  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={color} stroke="#d7d7d7" strokeWidth={0.8} />
      {Array.from({ length: screws }).map((_, i) => (
        <Screw key={i} x={spacing * i + spacing / 2} y={h / 2} />
      ))}
    </Group>
  );
}

function SideConnector({
  x,
  y,
  pins = 3,
}: {
  x: number;
  y: number;
  pins?: number;
}) {
  const w = 32;
  const h = pins * 18 + 6;
  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={GREEN} stroke="#d7d7d7" strokeWidth={0.8} />
      {Array.from({ length: pins }).map((_, i) => (
        <Rect
          key={i}
          x={4}
          y={6 + i * 18}
          width={24}
          height={8}
          fill="#8bc38c"
          opacity={0.35}
          cornerRadius={1}
        />
      ))}
    </Group>
  );
}

function TopInfoPanel() {
  const x = 32;
  const y = 8;
  const w = W - 64;
  const h = 52;

  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={PANEL} stroke={PANEL_EDGE} strokeWidth={0.8} />

      {/* left power marker */}
      <Line points={[8, 0, 24, 0, 16, 8]} closed fill="#d9a72d" />
      <Line points={[26, 0, 42, 0, 34, 8]} closed fill="#f3f3f3" />
      <Line points={[44, 0, 60, 0, 52, 8]} closed fill={BLACK} />

      <Text x={8} y={16} text="+" fontSize={10} fontStyle="bold" fill={INK} />
      <Text x={48} y={16} text="-" fontSize={10} fontStyle="bold" fill={INK} />
      <Text x={10} y={30} text="Power" fontSize={12} fontStyle="bold" fill={INK} />
      <Text x={8} y={46} text="24 VDC" fontSize={12} fontStyle="bold" fill={INK} />

      {/* reset button */}
      <Circle x={66} y={18} radius={6} fill="#333" />
      <Text x={58} y={32} text="R" fontSize={10} fill={INK} />

      {/* leds */}
      {[10, 25, 40].map((yy, i) => (
        <Circle
          key={i}
          x={100}
          y={yy}
          radius={5}
          fill="#102a16"
          stroke="#294032"
          strokeWidth={1}
        />
      ))}

      <Text x={115} y={4} text="⏻" fontSize={14} fill={INK} />
      <Text x={114} y={19} text="♡" fontSize={14} fill={INK} />
      <Text x={114} y={34} text="L1" fontSize={12} fontStyle="bold" fill={INK} />

      {/* SB labels */}
      <Line points={[176, 0, 208, 0, 208, 8, 176, 8, 192, 4]} closed fill={PURPLE} />
      <Line points={[226, 0, 258, 0, 258, 8, 226, 8, 242, 4]} closed fill={PURPLE} />
      <Text x={182} y={26} text="SB - 1" fontSize={11} fontStyle="bold" fill={INK} />
      <Text x={232} y={26} text="SB - 2" fontSize={11} fontStyle="bold" fill={INK} />
    </Group>
  );
}

function CentrePlate() {
  const x = 28;
  const y = 96;
  const w = W - 56;
  const h = 92;

  return (
    <Group x={x} y={y}>
      {/* recessed area */}
      <Rect
        x={-8}
        y={-8}
        width={w + 16}
        height={h + 16}
        fill="#e6e1d7"
        stroke={BODY_EDGE}
        strokeWidth={0.6}
      />
      <Rect
        width={w}
        height={h}
        fill="#f6f6f4"
        stroke={PANEL_EDGE}
        strokeWidth={0.8}
        cornerRadius={12}
      />

      {/* logo text */}
      <Text x={18} y={22} text="✣" fontSize={22} fill={TEAL} />
      <Text x={40} y={22} text="NUBE" fontSize={22} fontStyle="bold" fill="#404040" />
      <Text x={132} y={22} text="iO" fontSize={22} fill="#555" />

      {/* mesh pattern */}
      {[
        [120, 18, 198, 18],
        [138, 34, 214, 34],
        [152, 50, 220, 50],
        [166, 66, 220, 66],
        [182, 82, 220, 82],
      ].map((pts, i) => (
        <Line key={i} points={pts} stroke="#dadada" strokeWidth={0.8} />
      ))}

      {[
        [132, 12, 220, 82],
        [148, 12, 220, 66],
        [164, 12, 220, 50],
        [180, 12, 220, 34],
        [196, 12, 220, 18],
        [132, 12, 196, 82],
        [148, 12, 180, 82],
      ].map((pts, i) => (
        <Line
          key={`d-${i}`}
          points={pts}
          stroke={["#e3d5cf", "#cdd8e6", "#d9e3ce", "#ead2e2", "#e9d9b8", "#d0d0d0", "#d8c7e9"][i % 7]}
          strokeWidth={0.8}
          opacity={0.95}
        />
      ))}

      <Text
        x={120}
        y={74}
        width={90}
        text="RUBIX COMPUTE"
        fontSize={10}
        fontStyle="bold"
        align="right"
        fill="#333"
      />
      <Rect x={116} y={73} width={2} height={18} fill={TEAL} />
    </Group>
  );
}

function BottomInfoPanel() {
  const x = 32;
  const y = H - 42;
  const w = W - 64;
  const h = 42;

  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={PANEL} stroke={PANEL_EDGE} strokeWidth={0.8} />

      {/* ETH-1 */}
      <Text x={10} y={18} text="ETH - 1" fontSize={10} fontStyle="bold" fill={INK} />
      <Line points={[2, 42, 34, 42, 34, 36, 18, 39]} closed fill={BLUE} />

      {/* ETH-2 */}
      <Text x={62} y={18} text="ETH - 2" fontSize={10} fontStyle="bold" fill={INK} />
      <Line points={[54, 42, 86, 42, 86, 36, 70, 39]} closed fill={BLUE} />

      {/* 485-1 */}
      <Text x={114} y={18} text="485-1" fontSize={10} fontStyle="bold" fill={INK} />
      <Text x={108} y={32} text="+" fontSize={8} fontStyle="bold" fill={INK} />
      <Text x={121} y={32} text="-" fontSize={8} fontStyle="bold" fill={INK} />
      <Text x={135} y={32} text="G" fontSize={8} fontStyle="bold" fill={INK} />
      <Line points={[104, 42, 136, 42, 136, 34, 120, 40]} closed fill={GREEN_DARK} />
      <Line points={[136, 42, 168, 42, 168, 34, 152, 40]} closed fill={GREEN} />

      {/* 485-2 */}
      <Text x={168} y={18} text="485-2" fontSize={10} fontStyle="bold" fill={INK} />
      <Text x={162} y={32} text="+" fontSize={8} fontStyle="bold" fill={INK} />
      <Text x={175} y={32} text="-" fontSize={8} fontStyle="bold" fill={INK} />
      <Text x={189} y={32} text="G" fontSize={8} fontStyle="bold" fill={INK} />
      <Line points={[158, 42, 190, 42, 190, 34, 174, 40]} closed fill={GREEN_DARK} />
      <Line points={[190, 42, 222, 42, 222, 34, 206, 40]} closed fill={GREEN} />

      {/* LoRa */}
      <Text x={236} y={8} text="◉" fontSize={12} fill="#777" />
      <Text x={230} y={18} text="LoRa" fontSize={10} fontStyle="bold" fill={INK} />
      <Line points={[224, 42, 246, 42, 246, 36, 235, 40]} closed fill="#84c3ea" />
    </Group>
  );
}

/* ── Component ──────────────────────────────────────── */
export function RubixComputeNode({
  node,
  selected,
  dark: _dark,
  onSelect,
  onCtrlSelect,
  onDragMove,
  onDragEnd,
  onPortClick,
  portClickable = false,
}: Props) {
  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragMove(node.id, e.target.x(), e.target.y());

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragEnd?.(node.id, e.target.x(), e.target.y());

  const status = STATUS_COLOR[node.status];

  return (
    <Group
      x={node.x}
      y={node.y}
      draggable
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        if (e.evt.ctrlKey || e.evt.metaKey) onCtrlSelect?.(node.id);
        else onSelect(node.id);
      }}
      onTap={() => onSelect(node.id)}
    >
      {selected && (
        <Rect
          x={-8}
          y={-26}
          width={W + 16}
          height={H + 54}
          stroke="#2563eb"
          strokeWidth={1.5}
          dash={[4, 4]}
          cornerRadius={R + 2}
          listening={false}
        />
      )}

      {/* top power connector */}
      <TerminalBlock x={22} y={-24} w={46} h={24} color={ORANGE} screws={3} />

      {/* bottom connectors */}
      <TerminalBlock x={118} y={H - 2} w={44} h={24} color={GREEN} screws={3} />
      <TerminalBlock x={170} y={H - 2} w={44} h={24} color={GREEN} screws={3} />

      {/* right-side connectors */}
      <SideConnector x={W} y={86} pins={3} />
      <SideConnector x={W} y={124} pins={3} />

      {/* body */}
      <Rect
        width={W}
        height={H}
        fill={BODY}
        stroke={BODY_EDGE}
        strokeWidth={1.4}
        cornerRadius={R}
        shadowColor="#b8b1a6"
        shadowBlur={6}
        shadowOffset={{ x: 0, y: 2 }}
        shadowOpacity={0.35}
      />

      {/* side walls */}
      <Rect x={0} y={0} width={22} height={H} fill="#f7f4ec" />
      <Rect x={W - 22} y={0} width={22} height={H} fill="#f7f4ec" />

      {/* side slots */}
      <SideSlots x={0} />
      <SideSlots x={W - 9} />

      {/* top panel */}
      <TopInfoPanel />

      {/* top recess channel */}
      <Rect x={32} y={66} width={W - 64} height={14} fill="#ece8de" stroke={BODY_EDGE} strokeWidth={0.7} />

      {/* mid ridge */}
      <Rect x={0} y={92} width={W} height={5} fill="#e2ddd3" opacity={0.95} />

      {/* centre label plate */}
      <CentrePlate />

      {/* lower recess channel */}
      <Rect x={32} y={214} width={W - 64} height={14} fill="#ece8de" stroke={BODY_EDGE} strokeWidth={0.7} />

      {/* bottom panel */}
      <BottomInfoPanel />

      {/* status led */}
      <Circle x={28} y={122} radius={3.5} fill={status} stroke="#394150" strokeWidth={0.5} />

      {/* ports */}
      {node.ports.map((port) => {
        const p = portXY(port, W, H);
        const dx = port.side === "left" ? -18 : port.side === "right" ? 18 : 0;
        const dy = port.side === "top" ? -18 : port.side === "bottom" ? 18 : 0;
        const isClickable = portClickable && !!onPortClick;

        return (
          <Group
            key={port.id}
            listening={isClickable}
            onClick={
              isClickable
                ? (e) => {
                    e.cancelBubble = true;
                    onPortClick!(node.id, port.id);
                  }
                : undefined
            }
            onTap={
              isClickable
                ? (e) => {
                    e.cancelBubble = true;
                    onPortClick!(node.id, port.id);
                  }
                : undefined
            }
          >
            <Line
              points={[p.x, p.y, p.x + dx, p.y + dy]}
              stroke={BODY_EDGE}
              strokeWidth={1}
            />
            {isClickable && (
              <Rect
                x={p.x + dx - 12}
                y={p.y + dy - 12}
                width={24}
                height={24}
                fill="transparent"
              />
            )}
            <Circle
              x={p.x + dx}
              y={p.y + dy}
              radius={5}
              fill={isClickable ? "#2563eb" : "#ffffff"}
              stroke={isClickable ? "#2563eb" : "#475569"}
              strokeWidth={isClickable ? 2 : 1}
              listening={false}
            />
          </Group>
        );
      })}
    </Group>
  );
}

function portXY(port: Port, w: number, h: number) {
  switch (port.side) {
    case "top":
      return { x: w * port.offset, y: 0 };
    case "bottom":
      return { x: w * port.offset, y: h };
    case "left":
      return { x: 0, y: h * port.offset };
    case "right":
      return { x: w, y: h * port.offset };
  }
}