use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Port {
    pub id: String,
    pub label: String,
    pub side: String,
    pub offset: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub protocol: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    /// Preserve any extra fields from the frontend.
    #[serde(flatten)]
    pub extra: serde_json::Map<String, serde_json::Value>,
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
    /// Preserve any extra fields (tag, model, address, status, points, etc.)
    #[serde(flatten)]
    pub extra: serde_json::Map<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CableEndpoint {
    #[serde(rename = "nodeId")]
    pub node_id: String,
    #[serde(rename = "portId")]
    pub port_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Waypoint {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cable {
    pub id: String,
    pub from: CableEndpoint,
    pub to: CableEndpoint,
    pub protocol: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub waypoints: Option<Vec<Waypoint>>,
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
    /// Label position along the line as 0..1 ratio.
    #[serde(skip_serializing_if = "Option::is_none", rename = "labelOffset")]
    pub label_offset: Option<f64>,
    /// "dashed" | "dotted" | "solid". Defaults to dashed when omitted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub style: Option<String>,
    /// Stroke width in pixels. Defaults to 1 when omitted.
    #[serde(skip_serializing_if = "Option::is_none", rename = "strokeWidth")]
    pub stroke_width: Option<f64>,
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
