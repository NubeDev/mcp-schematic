use rmcp::{ServerHandler, model::{ServerCapabilities, ServerInfo}, schemars, tool};
use serde_json::json;

use crate::types::{BmsNode, Cable, CableEndpoint, Diagram, DiagramState, Port, ZoneLine};

use super::BmsMcpServer;
use super::instructions::INSTRUCTIONS;

#[tool(tool_box)]
impl BmsMcpServer {
    #[tool(description = "Get detailed instructions, data model reference, layout guidelines, and examples for using this MCP server. Call this first if unsure how to build a diagram.")]
    pub fn get_instructions(&self) -> String {
        INSTRUCTIONS.to_string()
    }

    #[tool(description = "Get skills — pre-built workflows and step-by-step recipes for common BMS diagram tasks. Call this to learn how to efficiently accomplish specific goals. This file is user-editable on disk.")]
    pub fn get_skills(&self) -> String {
        super::skills::load_skills()
    }

    #[tool(description = "List all available component types (node types with sizes, default ports, supported protocols), cable protocols, port kinds, and device statuses. Use this to discover what you can place on a diagram.")]
    pub fn list_components(&self) -> String {
        serde_json::to_string_pretty(&crate::catalog::full_catalog_json()).unwrap()
    }

    // --- Diagram CRUD ---

    #[tool(description = "List all diagrams. Returns array of {id, name}.")]
    pub fn list_diagrams(&self) -> String {
        let state = self.state.read().unwrap();
        let list: Vec<_> = state.diagrams.values()
            .map(|d| json!({ "id": d.id, "name": d.name }))
            .collect();
        serde_json::to_string_pretty(&list).unwrap()
    }

    #[tool(description = "Create a new empty diagram and optionally switch to it")]
    pub fn create_diagram(
        &self,
        #[tool(param)]
        #[schemars(description = "Name for the new diagram")]
        name: String,
        #[tool(param)]
        #[schemars(description = "Whether to switch the active diagram to the new one (default: true)")]
        set_active: Option<bool>,
    ) -> String {
        let id = uuid::Uuid::new_v4().to_string();
        let diagram = Diagram {
            id: id.clone(),
            name: name.clone(),
            state: DiagramState { nodes: vec![], cables: vec![], zone_lines: vec![] },
        };
        let mut state = self.state.write().unwrap();
        state.diagrams.insert(id.clone(), diagram);
        if set_active.unwrap_or(true) {
            state.active_id = id.clone();
        }
        json!({ "ok": true, "id": id, "name": name }).to_string()
    }

    #[tool(description = "Delete a diagram by ID. Cannot delete the last remaining diagram.")]
    pub fn delete_diagram(
        &self,
        #[tool(param)]
        #[schemars(description = "Diagram ID to delete")]
        diagram_id: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        if state.diagrams.len() <= 1 {
            return json!({ "error": "cannot delete the last diagram" }).to_string();
        }
        if state.diagrams.remove(&diagram_id).is_some() {
            if state.active_id == diagram_id {
                state.active_id = state.diagrams.keys().next().unwrap().clone();
            }
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "diagram not found" }).to_string()
        }
    }

    #[tool(description = "Rename a diagram")]
    pub fn rename_diagram(
        &self,
        #[tool(param)]
        #[schemars(description = "Diagram ID")]
        diagram_id: String,
        #[tool(param)]
        #[schemars(description = "New name")]
        name: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        if let Some(d) = state.diagrams.get_mut(&diagram_id) {
            d.name = name;
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "diagram not found" }).to_string()
        }
    }

    #[tool(description = "Get the currently active diagram ID and name")]
    pub fn get_active_diagram_id(&self) -> String {
        let state = self.state.read().unwrap();
        if let Some(d) = state.active() {
            json!({ "id": d.id, "name": d.name }).to_string()
        } else {
            json!({ "error": "no active diagram" }).to_string()
        }
    }

    #[tool(description = "Switch the active diagram")]
    pub fn switch_diagram(
        &self,
        #[tool(param)]
        #[schemars(description = "Diagram ID to switch to")]
        diagram_id: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        if state.diagrams.contains_key(&diagram_id) {
            state.active_id = diagram_id;
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "diagram not found" }).to_string()
        }
    }

    #[tool(description = "Duplicate a diagram")]
    pub fn duplicate_diagram(
        &self,
        #[tool(param)]
        #[schemars(description = "Source diagram ID to copy")]
        diagram_id: String,
        #[tool(param)]
        #[schemars(description = "Name for the copy")]
        name: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let source = match state.diagrams.get(&diagram_id) {
            Some(d) => d.clone(),
            None => return json!({ "error": "diagram not found" }).to_string(),
        };
        let new_id = uuid::Uuid::new_v4().to_string();
        let copy = Diagram { id: new_id.clone(), name, state: source.state };
        state.diagrams.insert(new_id.clone(), copy);
        json!({ "ok": true, "id": new_id }).to_string()
    }

    // --- Node/cable tools (operate on active diagram) ---

    #[tool(description = "Get the full active diagram state (all nodes and cables)")]
    pub fn get_diagram(&self) -> String {
        let state = self.state.read().unwrap();
        match state.active() {
            Some(d) => serde_json::to_string_pretty(d).unwrap(),
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "List all nodes in the active diagram")]
    pub fn list_nodes(&self) -> String {
        let state = self.state.read().unwrap();
        match state.active() {
            Some(d) => serde_json::to_string_pretty(&d.state.nodes).unwrap(),
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Add a BMS equipment node to the active diagram. Types: controller, sensor, actuator, switch, router, panel, chiller, ahu, vav, io16, rc6. ports_json is a JSON array like [{\"id\":\"p1\",\"label\":\"ETH\",\"side\":\"bottom\",\"offset\":0.5}]")]
    pub fn add_node(
        &self,
        #[tool(param)]
        #[schemars(description = "Node type: controller, sensor, actuator, switch, router, panel, chiller, ahu, vav")]
        node_type: String,
        #[tool(param)]
        #[schemars(description = "Display label for the node")]
        label: String,
        #[tool(param)]
        #[schemars(description = "X position on canvas")]
        x: f64,
        #[tool(param)]
        #[schemars(description = "Y position on canvas")]
        y: f64,
        #[tool(param)]
        #[schemars(description = "JSON array of ports")]
        ports_json: Option<String>,
    ) -> String {
        let id = uuid::Uuid::new_v4().to_string();
        let ports: Vec<Port> = ports_json
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        let node = BmsNode { id: id.clone(), node_type, label, x, y, ports, extra: Default::default() };
        let mut state = self.state.write().unwrap();
        match state.active_mut() {
            Some(d) => { d.state.nodes.push(node); json!({ "ok": true, "id": id }).to_string() }
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Move a node to a new position in the active diagram")]
    pub fn move_node(
        &self,
        #[tool(param)]
        #[schemars(description = "Node ID to move")]
        node_id: String,
        #[tool(param)]
        #[schemars(description = "New X position")]
        x: f64,
        #[tool(param)]
        #[schemars(description = "New Y position")]
        y: f64,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        if let Some(node) = d.state.nodes.iter_mut().find(|n| n.id == node_id) {
            node.x = x;
            node.y = y;
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "node not found" }).to_string()
        }
    }

    #[tool(description = "Remove a node and all its connected cables from the active diagram")]
    pub fn remove_node(
        &self,
        #[tool(param)]
        #[schemars(description = "Node ID to remove")]
        node_id: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        let before = d.state.nodes.len();
        d.state.nodes.retain(|n| n.id != node_id);
        d.state.cables.retain(|c| c.from.node_id != node_id && c.to.node_id != node_id);
        if d.state.nodes.len() < before {
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "node not found" }).to_string()
        }
    }

    #[tool(description = "Add a cable between two ports in the active diagram. Protocols: bacnet-ip, bacnet-mstp, modbus, lonworks, ethernet")]
    pub fn add_cable(
        &self,
        #[tool(param)]
        #[schemars(description = "Source node ID")]
        from_node_id: String,
        #[tool(param)]
        #[schemars(description = "Source port ID")]
        from_port_id: String,
        #[tool(param)]
        #[schemars(description = "Target node ID")]
        to_node_id: String,
        #[tool(param)]
        #[schemars(description = "Target port ID")]
        to_port_id: String,
        #[tool(param)]
        #[schemars(description = "Protocol: bacnet-ip, bacnet-mstp, modbus, lonworks, ethernet")]
        protocol: String,
        #[tool(param)]
        #[schemars(description = "Optional cable label")]
        label: Option<String>,
    ) -> String {
        let id = uuid::Uuid::new_v4().to_string();
        let cable = Cable {
            id: id.clone(),
            from: CableEndpoint { node_id: from_node_id, port_id: from_port_id },
            to: CableEndpoint { node_id: to_node_id, port_id: to_port_id },
            protocol,
            label,
            waypoints: None,
        };
        let mut state = self.state.write().unwrap();
        match state.active_mut() {
            Some(d) => { d.state.cables.push(cable); json!({ "ok": true, "id": id }).to_string() }
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Remove a cable by ID from the active diagram")]
    pub fn remove_cable(
        &self,
        #[tool(param)]
        #[schemars(description = "Cable ID to remove")]
        cable_id: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        let before = d.state.cables.len();
        d.state.cables.retain(|c| c.id != cable_id);
        if d.state.cables.len() < before {
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "cable not found" }).to_string()
        }
    }

    #[tool(description = "Clear the active diagram (remove all nodes and cables)")]
    pub fn clear_diagram(&self) -> String {
        let mut state = self.state.write().unwrap();
        match state.active_mut() {
            Some(d) => { d.state.nodes.clear(); d.state.cables.clear(); json!({ "ok": true }).to_string() }
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Update one or more fields on a node in the active diagram. Any unspecified field is left unchanged. Use this to set appearance (color, icon) or metadata (tag, model, address, status). To move a node use move_node; to rename use rename_node (or pass `label` here).")]
    pub fn update_node(
        &self,
        #[tool(param)]
        #[schemars(description = "Node ID to update")]
        node_id: String,
        #[tool(param)]
        #[schemars(description = "New display label")]
        label: Option<String>,
        #[tool(param)]
        #[schemars(description = "Short identifier tag, e.g. 'DDC-04'")]
        tag: Option<String>,
        #[tool(param)]
        #[schemars(description = "Equipment model string, e.g. 'Rubix-Compute-5'")]
        model: Option<String>,
        #[tool(param)]
        #[schemars(description = "Network or bus address, e.g. '192.168.1.10' or 'MS/TP 12'")]
        address: Option<String>,
        #[tool(param)]
        #[schemars(description = "Device status: online | alarm | offline | maintenance")]
        status: Option<String>,
        #[tool(param)]
        #[schemars(description = "Per-node accent color as a hex string, e.g. '#3b82f6'. Pass an empty string to clear the override and fall back to the type's default.")]
        color: Option<String>,
        #[tool(param)]
        #[schemars(description = "Icon name override (lucide icon name, e.g. 'Server', 'Cpu', 'Thermometer'). Pass an empty string to clear and fall back to the type's default.")]
        icon: Option<String>,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        let node = match d.state.nodes.iter_mut().find(|n| n.id == node_id) {
            Some(n) => n,
            None => return json!({ "error": "node not found" }).to_string(),
        };
        if let Some(v) = label { node.label = v; }
        // String fields stored in `extra`. Empty string clears the override.
        for (key, val) in [
            ("tag", tag),
            ("model", model),
            ("address", address),
            ("status", status),
            ("color", color),
            ("icon", icon),
        ] {
            if let Some(s) = val {
                if s.is_empty() {
                    node.extra.remove(key);
                } else {
                    node.extra.insert(key.to_string(), json!(s));
                }
            }
        }
        json!({ "ok": true }).to_string()
    }

    #[tool(description = "Rename a node in the active diagram")]
    pub fn rename_node(
        &self,
        #[tool(param)]
        #[schemars(description = "Node ID")]
        node_id: String,
        #[tool(param)]
        #[schemars(description = "New label")]
        label: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        if let Some(node) = d.state.nodes.iter_mut().find(|n| n.id == node_id) {
            node.label = label;
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "node not found" }).to_string()
        }
    }

    // --- Zone lines (floor / level / area dividers) ---

    #[tool(description = "List all zone lines (floor / level / section dividers) in the active diagram. Each zone has: id, orientation (horizontal|vertical), position (Y for horizontal, X for vertical), optional label, style (dashed|dotted|solid), and color.")]
    pub fn list_zone_lines(&self) -> String {
        let state = self.state.read().unwrap();
        match state.active() {
            Some(d) => serde_json::to_string_pretty(&d.state.zone_lines).unwrap(),
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Add a zone line to the active diagram. Used to delimit floors, levels, or building sections. A 'horizontal' zone has constant Y and spans the diagram width (use it for floors). A 'vertical' zone has constant X and spans the diagram height (use it for wings/sections).")]
    pub fn add_zone_line(
        &self,
        #[tool(param)]
        #[schemars(description = "Orientation: 'horizontal' (floor/level) or 'vertical' (section/wing)")]
        orientation: String,
        #[tool(param)]
        #[schemars(description = "Position on the orthogonal axis. For horizontal zones this is Y (e.g. 200 for upper floor, 500 for ground). For vertical zones this is X.")]
        position: f64,
        #[tool(param)]
        #[schemars(description = "Optional display label, e.g. 'Level 1' or 'East Wing'")]
        label: Option<String>,
        #[tool(param)]
        #[schemars(description = "Optional stroke style: 'dashed' (default), 'dotted', or 'solid'")]
        style: Option<String>,
        #[tool(param)]
        #[schemars(description = "Optional hex color, e.g. '#64748b'. Defaults to the theme slate color.")]
        color: Option<String>,
    ) -> String {
        if orientation != "horizontal" && orientation != "vertical" {
            return json!({ "error": "orientation must be 'horizontal' or 'vertical'" }).to_string();
        }
        let id = uuid::Uuid::new_v4().to_string();
        let zone = ZoneLine {
            id: id.clone(),
            orientation,
            position,
            label,
            label_offset: None,
            style,
            stroke_width: None,
            color,
        };
        let mut state = self.state.write().unwrap();
        match state.active_mut() {
            Some(d) => {
                d.state.zone_lines.push(zone);
                json!({ "ok": true, "id": id }).to_string()
            }
            None => json!({ "error": "no active diagram" }).to_string(),
        }
    }

    #[tool(description = "Update an existing zone line. Any unspecified field is left unchanged. Use this to rename a floor, move it to a new position, or change its style/color.")]
    pub fn update_zone_line(
        &self,
        #[tool(param)]
        #[schemars(description = "Zone line ID to update")]
        zone_id: String,
        #[tool(param)]
        #[schemars(description = "New position on the orthogonal axis")]
        position: Option<f64>,
        #[tool(param)]
        #[schemars(description = "New display label")]
        label: Option<String>,
        #[tool(param)]
        #[schemars(description = "New style: 'dashed', 'dotted', or 'solid'")]
        style: Option<String>,
        #[tool(param)]
        #[schemars(description = "New hex color, e.g. '#64748b'")]
        color: Option<String>,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        if let Some(zone) = d.state.zone_lines.iter_mut().find(|z| z.id == zone_id) {
            if let Some(p) = position { zone.position = p; }
            if let Some(l) = label { zone.label = if l.is_empty() { None } else { Some(l) }; }
            if let Some(s) = style { zone.style = Some(s); }
            if let Some(c) = color { zone.color = Some(c); }
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "zone line not found" }).to_string()
        }
    }

    #[tool(description = "Remove a zone line by ID from the active diagram")]
    pub fn remove_zone_line(
        &self,
        #[tool(param)]
        #[schemars(description = "Zone line ID to remove")]
        zone_id: String,
    ) -> String {
        let mut state = self.state.write().unwrap();
        let d = match state.active_mut() { Some(d) => d, None => return json!({ "error": "no active diagram" }).to_string() };
        let before = d.state.zone_lines.len();
        d.state.zone_lines.retain(|z| z.id != zone_id);
        if d.state.zone_lines.len() < before {
            json!({ "ok": true }).to_string()
        } else {
            json!({ "error": "zone line not found" }).to_string()
        }
    }
}

#[tool(tool_box)]
impl ServerHandler for BmsMcpServer {
    fn get_info(&self) -> ServerInfo {
        ServerInfo {
            instructions: Some("BMS Diagram MCP Server — create and manipulate multiple Building Management System network diagrams. Call get_instructions for the full data model, layout guidelines, and examples. Use list_diagrams, create_diagram, switch_diagram to manage multiple diagrams.".into()),
            capabilities: ServerCapabilities::builder().enable_tools().build(),
            ..Default::default()
        }
    }
}
