use serde::Serialize;
use serde_json::json;

#[derive(Debug, Clone, Serialize)]
pub struct ComponentDef {
    pub node_type: &'static str,
    pub label: &'static str,
    pub monogram: &'static str,
    pub accent: &'static str,
    pub width: u32,
    pub height: u32,
    pub default_ports: Vec<DefaultPort>,
    pub supported_protocols: Vec<&'static str>,
}

#[derive(Debug, Clone, Serialize)]
pub struct DefaultPort {
    pub id: &'static str,
    pub label: &'static str,
    pub side: &'static str,
    pub offset: f64,
    pub kind: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct ProtocolDef {
    pub id: &'static str,
    pub label: &'static str,
    pub color: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct PortKindDef {
    pub id: &'static str,
    pub label: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct StatusDef {
    pub id: &'static str,
    pub label: &'static str,
    pub color: &'static str,
}

pub fn component_catalog() -> Vec<ComponentDef> {
    vec![
        ComponentDef {
            node_type: "panel", label: "Server / Panel", monogram: "SRV", accent: "#3b82f6",
            width: 224, height: 112,
            default_ports: vec![
                DefaultPort { id: "eth1", label: "ETH 1", side: "bottom", offset: 0.3, kind: "ethernet" },
                DefaultPort { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.7, kind: "ethernet" },
            ],
            supported_protocols: vec!["bacnet-ip", "ethernet"],
        },
        ComponentDef {
            node_type: "switch", label: "Network Switch", monogram: "SW", accent: "#818cf8",
            width: 224, height: 96,
            default_ports: vec![
                DefaultPort { id: "uplink", label: "Uplink", side: "top", offset: 0.5, kind: "ethernet" },
                DefaultPort { id: "p1", label: "Port 1", side: "bottom", offset: 0.25, kind: "ethernet" },
                DefaultPort { id: "p2", label: "Port 2", side: "bottom", offset: 0.5, kind: "ethernet" },
                DefaultPort { id: "p3", label: "Port 3", side: "bottom", offset: 0.75, kind: "ethernet" },
            ],
            supported_protocols: vec!["bacnet-ip", "ethernet"],
        },
        ComponentDef {
            node_type: "router", label: "Router", monogram: "RTR", accent: "#a78bfa",
            width: 192, height: 96,
            default_ports: vec![
                DefaultPort { id: "wan", label: "WAN", side: "top", offset: 0.5, kind: "ethernet" },
                DefaultPort { id: "lan1", label: "LAN 1", side: "bottom", offset: 0.3, kind: "ethernet" },
                DefaultPort { id: "lan2", label: "LAN 2", side: "bottom", offset: 0.7, kind: "ethernet" },
            ],
            supported_protocols: vec!["bacnet-ip", "ethernet"],
        },
        ComponentDef {
            node_type: "controller", label: "Controller", monogram: "DDC", accent: "#38bdf8",
            width: 208, height: 112,
            default_ports: vec![
                DefaultPort { id: "ip-in", label: "BACnet IP", side: "top", offset: 0.5, kind: "ethernet" },
                DefaultPort { id: "mstp1", label: "MS/TP 1", side: "bottom", offset: 0.3, kind: "rs485" },
                DefaultPort { id: "mstp2", label: "MS/TP 2", side: "bottom", offset: 0.7, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-ip", "bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "chiller", label: "Chiller", monogram: "CHL", accent: "#22d3ee",
            width: 192, height: 112,
            default_ports: vec![
                DefaultPort { id: "comm", label: "Comm", side: "top", offset: 0.5, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "ahu", label: "Air Handler", monogram: "AHU", accent: "#c084fc",
            width: 208, height: 112,
            default_ports: vec![
                DefaultPort { id: "comm", label: "MS/TP", side: "top", offset: 0.5, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-mstp", "lonworks"],
        },
        ComponentDef {
            node_type: "vav", label: "VAV Box", monogram: "VAV", accent: "#86efac",
            width: 160, height: 96,
            default_ports: vec![
                DefaultPort { id: "comm", label: "MS/TP", side: "top", offset: 0.5, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-mstp"],
        },
        ComponentDef {
            node_type: "sensor", label: "Sensor", monogram: "SNS", accent: "#34d399",
            width: 160, height: 80,
            default_ports: vec![
                DefaultPort { id: "comm", label: "Input", side: "top", offset: 0.5, kind: "io" },
            ],
            supported_protocols: vec!["bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "actuator", label: "Actuator", monogram: "ACT", accent: "#fb923c",
            width: 160, height: 80,
            default_ports: vec![
                DefaultPort { id: "comm", label: "Output", side: "top", offset: 0.5, kind: "io" },
            ],
            supported_protocols: vec!["bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "rc6", label: "RUBIX Compute", monogram: "RC6", accent: "#2ca6a1",
            width: 250, height: 280,
            default_ports: vec![
                DefaultPort { id: "eth1", label: "ETH 1", side: "bottom", offset: 0.2, kind: "ethernet" },
                DefaultPort { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.4, kind: "ethernet" },
                DefaultPort { id: "rs485-1", label: "485-1", side: "bottom", offset: 0.6, kind: "rs485" },
                DefaultPort { id: "rs485-2", label: "485-2", side: "bottom", offset: 0.8, kind: "rs485" },
                DefaultPort { id: "sb1", label: "SB-1", side: "top", offset: 0.3, kind: "rs485" },
                DefaultPort { id: "sb2", label: "SB-2", side: "top", offset: 0.7, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-ip", "bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "wall-sensor", label: "Wall Sensor", monogram: "WS", accent: "#a3e635",
            width: 120, height: 140,
            default_ports: vec![
                DefaultPort { id: "comm", label: "Comm", side: "top", offset: 0.5, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-mstp", "modbus"],
        },
        ComponentDef {
            node_type: "wireless-sensor", label: "Wireless Sensor", monogram: "WLS", accent: "#0891b2",
            width: 100, height: 120,
            default_ports: vec![
                DefaultPort { id: "comm", label: "Comm", side: "bottom", offset: 0.5, kind: "rs485" },
            ],
            supported_protocols: vec!["bacnet-ip", "modbus"],
        },
        ComponentDef {
            node_type: "ethernet-switch", label: "Ethernet Switch", monogram: "ESW", accent: "#6366f1",
            width: 300, height: 110,
            default_ports: vec![
                DefaultPort { id: "uplink", label: "Uplink", side: "top", offset: 0.5, kind: "ethernet" },
                DefaultPort { id: "p1", label: "Port 1", side: "bottom", offset: 0.15, kind: "ethernet" },
                DefaultPort { id: "p2", label: "Port 2", side: "bottom", offset: 0.35, kind: "ethernet" },
                DefaultPort { id: "p3", label: "Port 3", side: "bottom", offset: 0.55, kind: "ethernet" },
                DefaultPort { id: "p4", label: "Port 4", side: "bottom", offset: 0.75, kind: "ethernet" },
            ],
            supported_protocols: vec!["bacnet-ip", "ethernet"],
        },
        ComponentDef {
            node_type: "server", label: "Server", monogram: "SVR", accent: "#0ea5e9",
            width: 160, height: 260,
            default_ports: vec![
                DefaultPort { id: "eth1", label: "ETH 1", side: "bottom", offset: 0.3, kind: "ethernet" },
                DefaultPort { id: "eth2", label: "ETH 2", side: "bottom", offset: 0.7, kind: "ethernet" },
            ],
            supported_protocols: vec!["bacnet-ip", "ethernet"],
        },
    ]
}

pub fn protocol_catalog() -> Vec<ProtocolDef> {
    vec![
        ProtocolDef { id: "bacnet-ip",   label: "BACnet/IP",     color: "#1d4ed8" },
        ProtocolDef { id: "bacnet-mstp", label: "BACnet MS/TP",  color: "#047857" },
        ProtocolDef { id: "modbus",      label: "Modbus RTU",    color: "#b45309" },
        ProtocolDef { id: "lonworks",    label: "LonWorks",      color: "#6d28d9" },
        ProtocolDef { id: "ethernet",    label: "Ethernet",      color: "#475569" },
    ]
}

pub fn port_kind_catalog() -> Vec<PortKindDef> {
    vec![
        PortKindDef { id: "ethernet", label: "Ethernet (RJ45)" },
        PortKindDef { id: "rs485",    label: "RS-485" },
        PortKindDef { id: "io",       label: "I/O (analog/digital)" },
        PortKindDef { id: "fiber",    label: "Fiber Optic" },
    ]
}

pub fn status_catalog() -> Vec<StatusDef> {
    vec![
        StatusDef { id: "online",      label: "Online",      color: "#10b981" },
        StatusDef { id: "alarm",       label: "Alarm",       color: "#ef4444" },
        StatusDef { id: "offline",     label: "Offline",     color: "#94a3b8" },
        StatusDef { id: "maintenance", label: "Maintenance", color: "#f59e0b" },
    ]
}

pub fn full_catalog_json() -> serde_json::Value {
    json!({
        "nodeTypes": component_catalog(),
        "protocols": protocol_catalog(),
        "portKinds": port_kind_catalog(),
        "statuses": status_catalog(),
    })
}
