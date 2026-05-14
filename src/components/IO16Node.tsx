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

const DEFAULT_W = 220;
const DEFAULT_H = 320;
const R = 7;

const BODY = "#f3f0e8";
const BODY_EDGE = "#c8c2b7";
const BODY_SHADOW = "#b8b1a6";

const DARK_BODY = "#27313d";
const DARK_EDGE = "#475569";

const BLACK = "#171717";
const BLUE = "#2f7fbd";
const GREEN = "#6fa76b";
const ORANGE = "#e95b25";

const LABEL_BG = "#d9d7d1";
const LABEL_STROKE = "#aaa59b";

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <Group x={x} y={y}>
      <Circle radius={8} fill="#6f6a61" stroke="#302d28" strokeWidth={1} />
      <Line points={[-5, -4, 5, 4]} stroke="#34302a" strokeWidth={1.5} />
    </Group>
  );
}

function TopTerminalBlock({
  y,
  fill,
}: {
  y: number;
  fill: string;
}) {
  const blockW = 156;
  const blockH = 38;
  const x = (DEFAULT_W - blockW) / 2;

  return (
    <Group x={x} y={y}>
      <Rect width={blockW} height={blockH} fill={fill} stroke="#d7d7d7" strokeWidth={0.8} />
      {[1, 2].map((i) => (
        <Line
          key={i}
          points={[(blockW / 3) * i, 0, (blockW / 3) * i, blockH]}
          stroke="#e5e7eb"
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: 9 }).map((_, i) => (
        <Screw key={i} x={14 + i * 16} y={blockH / 2} />
      ))}
    </Group>
  );
}

function BottomTerminalBlock({
  y,
  fill,
}: {
  y: number;
  fill: string;
}) {
  const blockW = 156;
  const blockH = 38;
  const x = (DEFAULT_W - blockW) / 2;

  return (
    <Group x={x} y={y}>
      <Rect width={blockW} height={blockH} fill={fill} stroke="#d7d7d7" strokeWidth={0.8} />
      {[1, 2].map((i) => (
        <Line
          key={i}
          points={[(blockW / 3) * i, 0, (blockW / 3) * i, blockH]}
          stroke="#e5e7eb"
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: 9 }).map((_, i) => (
        <Screw key={i} x={14 + i * 16} y={blockH / 2} />
      ))}
    </Group>
  );
}

function LabelStrip({
  y,
  title,
  bottom = false,
}: {
  y: number;
  title: string;
  bottom?: boolean;
}) {
  const x = 48;
  const w = DEFAULT_W - 96;
  const h = 52;

  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={LABEL_BG} stroke={LABEL_STROKE} strokeWidth={0.8} />
      <Text
        x={8}
        y={bottom ? 28 : 8}
        text="GND"
        fontSize={11}
        rotation={-90}
        fill="#4b5563"
        fontStyle="bold"
      />

      {Array.from({ length: 8 }).map((_, i) => (
        <Text
          key={i}
          x={28 + i * 14}
          y={bottom ? 22 : 10}
          text={`${i + 1}`}
          fontSize={11}
          fill="#4b5563"
          align="center"
        />
      ))}

      <Text
        x={0}
        y={bottom ? 8 : 34}
        width={w}
        text={title}
        fontSize={13}
        fill="#4b5563"
        fontStyle="bold"
        align="center"
      />

      {/* Blue triangular markings */}
      {Array.from({ length: 8 }).map((_, i) => (
        <Line
          key={i}
          points={[
            24 + i * 14,
            bottom ? h : 0,
            38 + i * 14,
            bottom ? h : 0,
            31 + i * 14,
            bottom ? h - 9 : 9,
          ]}
          closed
          fill={i % 2 === 0 ? "#2f7fbd" : "#2a6696"}
          opacity={0.75}
        />
      ))}
    </Group>
  );
}

function SideConnector({
  x,
  y,
  fill,
  pins,
  flip = false,
}: {
  x: number;
  y: number;
  fill: string;
  pins: number;
  flip?: boolean;
}) {
  const w = 34;
  const h = pins * 22;

  return (
    <Group x={x} y={y}>
      <Rect width={w} height={h} fill={fill} stroke="#e5e7eb" strokeWidth={0.8} />
      {Array.from({ length: pins }).map((_, i) => (
        <Screw key={i} x={flip ? 12 : 22} y={11 + i * 22} />
      ))}
    </Group>
  );
}

function SideSlots({ x }: { x: number }) {
  return (
    <Group x={x}>
      {[44, 68, 92, 220, 244, 268].map((y) => (
        <Rect
          key={y}
          x={0}
          y={y}
          width={10}
          height={7}
          fill="#111827"
          cornerRadius={3}
        />
      ))}
    </Group>
  );
}

function CentreLabel({ dark }: { dark: boolean }) {
  const x = 34;
  const y = 132;
  const w = DEFAULT_W - 68;
  const h = 86;

  return (
    <Group x={x} y={y}>
      <Rect
        width={w}
        height={h}
        fill={dark ? "#1e293b" : "#f6f6f2"}
        stroke={LABEL_STROKE}
        strokeWidth={0.8}
        cornerRadius={10}
      />

      <Text
        x={18}
        y={24}
        text="✣ NUBE iO"
        fontSize={20}
        fill={dark ? "#e2e8f0" : "#555"}
        fontStyle="bold"
      />

      {/* light mesh pattern */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Line
          key={`m1-${i}`}
          points={[80 + i * 18, 10, 140, 74]}
          stroke={dark ? "#334155" : "#d4d4d4"}
          strokeWidth={0.8}
          opacity={0.65}
        />
      ))}

      {[0, 1, 2, 3].map((i) => (
        <Line
          key={`m2-${i}`}
          points={[80, 74 - i * 14, 146, 74 - i * 14]}
          stroke={dark ? "#334155" : "#d4d4d4"}
          strokeWidth={0.8}
          opacity={0.65}
        />
      ))}

      <Circle
        x={w - 28}
        y={28}
        radius={16}
        fill="#d8c676"
        stroke="#b9a855"
        strokeWidth={1}
        opacity={0.9}
      />
      <Circle x={w - 28} y={28} radius={5} fill="#9b8d4d" opacity={0.6} />

      <Text
        x={70}
        y={66}
        width={w - 80}
        text="RUBIX iO 16"
        fontSize={12}
        fill={dark ? "#cbd5e1" : "#555"}
        fontStyle="bold"
        align="right"
      />
    </Group>
  );
}

export function IO16Node({
  node,
  selected,
  dark,
  onSelect,
  onCtrlSelect,
  onDragMove,
  onDragEnd,
  onPortClick,
  portClickable = false,
}: Props) {
  const body = dark ? DARK_BODY : BODY;
  const edge = dark ? DARK_EDGE : BODY_EDGE;

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragMove(node.id, e.target.x(), e.target.y());

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) =>
    onDragEnd?.(node.id, e.target.x(), e.target.y());

  const status = STATUS_COLOR[node.status];
  const W = node.w ?? DEFAULT_W;
  const H = node.h ?? DEFAULT_H;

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
          y={-50}
          width={W + 16}
          height={H + 100}
          stroke="#2563eb"
          strokeWidth={1.5}
          dash={[5, 4]}
          cornerRadius={10}
          listening={false}
        />
      )}

      {/* External terminal blocks */}
      <TopTerminalBlock y={-38} fill={BLACK} />
      <BottomTerminalBlock y={H} fill={BLUE} />

      {/* Side connectors */}
      <SideConnector x={-34} y={92} fill={ORANGE} pins={3} />
      <SideConnector x={-34} y={154} fill={GREEN} pins={3} />
      <SideConnector x={W} y={92} fill={GREEN} pins={3} flip />
      <SideConnector x={W} y={154} fill={GREEN} pins={3} flip />

      {/* Main enclosure */}
      <Rect
        width={W}
        height={H}
        fill={body}
        stroke={edge}
        strokeWidth={1.4}
        cornerRadius={R}
        shadowColor={BODY_SHADOW}
        shadowBlur={8}
        shadowOffset={{ x: 0, y: 3 }}
        shadowOpacity={dark ? 0 : 0.45}
      />

      {/* Side rails */}
      <Rect x={0} y={0} width={24} height={H} fill={dark ? "#334155" : "#f8f5ed"} cornerRadius={[R, 0, 0, R]} />
      <Rect x={W - 24} y={0} width={24} height={H} fill={dark ? "#334155" : "#f8f5ed"} cornerRadius={[0, R, R, 0]} />

      <SideSlots x={0} />
      <SideSlots x={W - 10} />

      {/* Recessed top/bottom channels */}
      <Rect x={32} y={52} width={W - 64} height={22} fill={dark ? "#202a35" : "#e8e3d9"} stroke={edge} strokeWidth={0.8} />
      <Rect x={32} y={236} width={W - 64} height={22} fill={dark ? "#202a35" : "#e8e3d9"} stroke={edge} strokeWidth={0.8} />

      {/* IO label strips */}
      <LabelStrip y={12} title="Universal Outputs" />
      <LabelStrip y={262} title="Universal Inputs" bottom />

      {/* Centre faceplate */}
      <Rect
        x={22}
        y={118}
        width={W - 44}
        height={114}
        fill={dark ? "#1c2530" : "#e8e4db"}
        stroke={edge}
        strokeWidth={0.8}
      />
      <CentreLabel dark={dark} />

      {/* Status LED */}
      <Circle x={42} y={210} radius={4} fill={status} stroke="#222" strokeWidth={0.5} />

      {/* Small node details, hidden into bottom face instead of big black UI bar */}
      <Text
        x={30}
        y={300}
        width={W - 60}
        text={`${node.tag}  ${node.label}`}
        fontSize={8}
        fill={dark ? "#94a3b8" : "#64748b"}
        align="center"
        ellipsis
        wrap="none"
      />

      {/* Clickable flow ports */}
      {node.ports.map((port) => {
        const p = portXY(port, W, H);
        const dx = port.side === "left" ? -44 : port.side === "right" ? 44 : 0;
        const dy = port.side === "top" ? -46 : port.side === "bottom" ? 46 : 0;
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
              stroke={edge}
              strokeWidth={1}
              opacity={0.6}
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
              fill={isClickable ? "#2563eb" : dark ? "#0f172a" : "#ffffff"}
              stroke={isClickable ? "#2563eb" : dark ? "#94a3b8" : "#475569"}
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