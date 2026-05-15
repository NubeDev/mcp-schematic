export type Side = "top" | "bottom" | "left" | "right";

export type Protocol =
  | "bacnet-ip"
  | "bacnet-mstp"
  | "modbus"
  | "lonworks"
  | "ethernet";

export type PortKind = "ethernet" | "rs485" | "io" | "fiber";

export interface Port {
  id: string;
  label: string;
  side: Side;
  /** Offset ratio along that side (0–1) */
  offset: number;
  kind: PortKind;
}

export type NodeType =
  | "controller"
  | "sensor"
  | "actuator"
  | "switch"
  | "router"
  | "panel"
  | "chiller"
  | "ahu"
  | "vav"
  | "io16"
  | "rc6"
  | "wall-sensor"
  | "wireless-sensor"
  | "ethernet-switch"
  | "server";

export type DeviceStatus = "online" | "alarm" | "offline" | "maintenance";

export interface DevicePoint {
  ref: string;
  name: string;
  units?: string;
  value?: string;
}

export interface BmsNode {
  id: string;
  type: NodeType;
  label: string;
  tag: string;
  model: string;
  address: string;
  status: DeviceStatus;
  x: number;
  y: number;
  ports: Port[];
  points?: DevicePoint[];
  /** Per-node accent color (hex). Falls back to theme default if absent. */
  color?: string;
  /** Custom icon name override. Derived from `type` if absent. */
  icon?: string;
  /** Per-node width override (canvas units). Falls back to NODE_SIZES if absent. */
  w?: number;
  /** Per-node height override (canvas units). Falls back to NODE_SIZES if absent. */
  h?: number;
}

export interface Cable {
  id: string;
  from: { nodeId: string; portId: string };
  to: { nodeId: string; portId: string };
  protocol: Protocol;
  label?: string;
  /** User-placed waypoints that override the auto-router between segments. */
  waypoints?: { x: number; y: number }[];
}

export type ZoneOrientation = "horizontal" | "vertical";
export type ZoneStyle = "dotted" | "dashed" | "solid";

/**
 * A guideline drawn across the canvas to delimit a region — typically a
 * building floor / level / zone. Renders as a labelled, dashed line that
 * spans the diagram's bounding box.
 */
export interface ZoneLine {
  id: string;
  /** "horizontal" → constant Y, full width. "vertical" → constant X, full height. */
  orientation: ZoneOrientation;
  /** Y for horizontal zones, X for vertical zones (canvas units). */
  position: number;
  /** Optional label (e.g. "Level 1", "Mechanical Room"). */
  label?: string;
  /**
   * Position of the label pill along the line as a 0..1 ratio of the line's
   * length. 0 = start, 1 = end. Defaults to a small value so the pill is
   * visible near the start.
   */
  labelOffset?: number;
  /** Stroke style — defaults to "dashed". */
  style?: ZoneStyle;
  /** Stroke width in pixels. Defaults to 1. */
  strokeWidth?: number;
  /** Stroke / label color (hex). Falls back to a theme default if absent. */
  color?: string;
}

export interface DiagramState {
  nodes: BmsNode[];
  cables: Cable[];
  zoneLines?: ZoneLine[];
}

export const ZONE_DEFAULT_COLOR = "#64748b";

export const ZONE_STYLE_DASH: Record<ZoneStyle, number[] | undefined> = {
  solid:  undefined,
  dashed: [10, 6],
  dotted: [2, 5],
};

export interface DiagramMeta {
  id: string;
  name: string;
}

export interface Diagram extends DiagramMeta, DiagramState {}

export const PROTOCOL_COLORS: Record<Protocol, string> = {
  "bacnet-ip":   "#1d4ed8",
  "bacnet-mstp": "#047857",
  modbus:        "#b45309",
  lonworks:      "#6d28d9",
  ethernet:      "#475569",
};

export const PROTOCOL_LABELS: Record<Protocol, string> = {
  "bacnet-ip":   "BACnet/IP",
  "bacnet-mstp": "BACnet MS/TP",
  modbus:        "Modbus RTU",
  lonworks:      "LonWorks",
  ethernet:      "Ethernet",
};

export const STATUS_COLOR: Record<DeviceStatus, string> = {
  online:      "#10b981",
  alarm:       "#ef4444",
  offline:     "#94a3b8",
  maintenance: "#f59e0b",
};

export const STATUS_LABEL: Record<DeviceStatus, string> = {
  online:      "Online",
  alarm:       "Alarm",
  offline:     "Offline",
  maintenance: "Maintenance",
};

export const NODE_SIZES: Record<NodeType, { w: number; h: number }> = {
  panel:      { w: 224, h: 112 },
  switch:     { w: 224, h: 96 },
  router:     { w: 192, h: 96 },
  controller: { w: 208, h: 112 },
  chiller:    { w: 192, h: 112 },
  ahu:        { w: 208, h: 112 },
  vav:        { w: 160, h: 96 },
  sensor:     { w: 160, h: 80 },
  actuator:   { w: 160, h: 80 },
  io16:              { w: 220, h: 320 },
  rc6:               { w: 330, h: 320 },
  "wall-sensor":     { w: 120, h: 140 },
  "wireless-sensor": { w: 100, h: 120 },
  "ethernet-switch": { w: 300, h: 110 },
  "server":          { w: 160, h: 260 },
};

/**
 * Per-node-type offset (in canvas units) from the body edge out to the
 * visible port pin. Each node component renders its pin "stub" a different
 * distance from the body — these MUST match the `dx`/`dy` values used in
 * the corresponding node renderer, otherwise cables won't terminate on
 * the visible pin the user clicked.
 *
 * `lr` = horizontal stub length for left/right ports.
 * `tb` = vertical stub length for top/bottom ports.
 */
export const NODE_PIN_OFFSETS: Record<NodeType, { lr: number; tb: number }> = {
  panel:             { lr: 8,  tb: 8  },
  switch:            { lr: 8,  tb: 8  },
  router:            { lr: 8,  tb: 8  },
  controller:        { lr: 8,  tb: 8  },
  chiller:           { lr: 8,  tb: 8  },
  ahu:               { lr: 8,  tb: 8  },
  vav:               { lr: 8,  tb: 8  },
  sensor:            { lr: 8,  tb: 8  },
  actuator:          { lr: 8,  tb: 8  },
  io16:              { lr: 44, tb: 46 },
  rc6:               { lr: 18, tb: 18 },
  "wall-sensor":     { lr: 20, tb: 20 },
  "wireless-sensor": { lr: 20, tb: 20 },
  "ethernet-switch": { lr: 24, tb: 24 },
  "server":          { lr: 24, tb: 24 },
};

export const NODE_KIND_TAG: Record<NodeType, string> = {
  controller: "DDC",
  sensor:     "SNS",
  actuator:   "ACT",
  switch:     "SW",
  router:     "RTR",
  panel:      "SRV",
  chiller:    "CH",
  ahu:        "AHU",
  vav:        "VAV",
  io16:              "IO16",
  rc6:               "RC6",
  "wall-sensor":     "WS",
  "wireless-sensor": "WLS",
  "ethernet-switch": "ESW",
  "server":          "SVR",
};

export const NODE_TYPE_LABEL: Record<NodeType, string> = {
  controller: "Controller",
  sensor:     "Sensor",
  actuator:   "Actuator",
  switch:     "Network Switch",
  router:     "Router",
  panel:      "Server / Panel",
  chiller:    "Chiller",
  ahu:        "Air Handler",
  vav:        "VAV Box",
  io16:              "RUBIX iO 16",
  rc6:               "RUBIX Compute",
  "wall-sensor":     "Wall Sensor",
  "wireless-sensor": "Wireless Sensor",
  "ethernet-switch": "Ethernet Switch",
  "server":          "Server",
};

/** Short monogram displayed inside the node card chip. */
export const NODE_MONOGRAM: Record<NodeType, string> = {
  controller: "DDC",
  sensor:     "SNS",
  actuator:   "ACT",
  switch:     "SW",
  router:     "RTR",
  panel:      "SRV",
  chiller:    "CHL",
  ahu:        "AHU",
  vav:        "VAV",
  io16:              "IO16",
  rc6:               "RC6",
  "wall-sensor":     "WS",
  "wireless-sensor": "WLS",
  "ethernet-switch": "ESW",
  "server":          "SVR",
};

/** Accent colour used for the left stripe + selection ring per node type. */
export const NODE_ACCENT: Record<NodeType, string> = {
  panel:      "#3b82f6",
  controller: "#38bdf8",
  switch:     "#818cf8",
  router:     "#a78bfa",
  sensor:     "#34d399",
  actuator:   "#fb923c",
  chiller:    "#22d3ee",
  ahu:        "#c084fc",
  vav:        "#86efac",
  io16:              "#14b8a6",
  rc6:               "#2ca6a1",
  "wall-sensor":     "#a3e635",
  "wireless-sensor": "#0891b2",
  "ethernet-switch": "#6366f1",
  "server":          "#0ea5e9",
};
