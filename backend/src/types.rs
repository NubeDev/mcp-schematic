use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Port {
    pub id: String,
    pub label: String,
    pub side: String,
    pub offset: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub protocol: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BmsNode {
    pub id: String,
    #[serde(rename = "type")]
    pub node_type: String,
    pub label: String,
    pub x: f64,
    pub y: f64,
    pub ports: Vec<Port>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CableEndpoint {
    #[serde(rename = "nodeId")]
    pub node_id: String,
    #[serde(rename = "portId")]
    pub port_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cable {
    pub id: String,
    pub from: CableEndpoint,
    pub to: CableEndpoint,
    pub protocol: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
}

/// Guideline drawn across the canvas to delimit a region — typically a
/// building floor / level / zone. Renders as a labelled, dashed line that
/// spans the diagram's bounding box.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ZoneLine {
    pub id: String,
    /// "horizontal" -> constant Y, full width. "vertical" -> constant X, full height.
    pub orientation: String,
    /// Y for horizontal zones, X for vertical zones (canvas units).
    pub position: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    /// "dashed" | "dotted" | "solid". Defaults to dashed when omitted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub style: Option<String>,
    /// Hex color for stroke + label border. Theme default if omitted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagramState {
    pub nodes: Vec<BmsNode>,
    pub cables: Vec<Cable>,
    #[serde(rename = "zoneLines", default, skip_serializing_if = "Vec::is_empty")]
    pub zone_lines: Vec<ZoneLine>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagramMeta {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagram {
    pub id: String,
    pub name: String,
    #[serde(flatten)]
    pub state: DiagramState,
}
