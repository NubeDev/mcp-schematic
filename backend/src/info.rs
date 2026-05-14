use serde_json::json;

use crate::catalog;
use crate::mcp::instructions::INSTRUCTIONS;

pub fn build_info(base_url: &str) -> serde_json::Value {
    json!({
        "name": "BMS Diagrams Server",
        "version": env!("CARGO_PKG_VERSION"),
        "description": "Building Management System network diagram editor with REST API and MCP (Model Context Protocol) server for AI agents.",

        "quickstart": format!(r#"## Quickstart

### 1. Run the server
```sh
cargo run --manifest-path backend/Cargo.toml -- serve          # HTTP API on :3020, MCP SSE on :3021
cargo run --manifest-path backend/Cargo.toml -- mcp            # MCP over stdio
```

### 2. Test it
```sh
# Health check
curl {base_url}/info

# List available components
curl {base_url}/api/components

# Get current diagram
curl {base_url}/api/diagram

# Create a new diagram
curl -X POST {base_url}/api/diagrams -H 'Content-Type: application/json' \
  -d '{{"name": "My Building"}}'

# Add a node
curl -X POST {base_url}/api/nodes -H 'Content-Type: application/json' \
  -d '{{"id":"","type":"panel","label":"BMS Server","x":400,"y":50,"ports":[{{"id":"eth1","label":"ETH 1","side":"bottom","offset":0.3}}]}}'

# Add a cable
curl -X POST {base_url}/api/cables -H 'Content-Type: application/json' \
  -d '{{"id":"","from":{{"nodeId":"<node1>","portId":"<port1>"}},"to":{{"nodeId":"<node2>","portId":"<port2>"}},"protocol":"bacnet-ip"}}'
```

### 3. MCP setup (for Claude / Copilot / AI agents)
Add to your MCP config (`.vscode/mcp.json`, `claude_desktop_config.json`, etc.):
```json
{{
  "mcpServers": {{
    "bms-diagrams": {{
      "command": "cargo",
      "args": ["run", "--manifest-path", "path/to/backend/Cargo.toml", "--", "mcp"]
    }}
  }}
}}
```
Or if using the compiled binary:
```json
{{
  "mcpServers": {{
    "bms-diagrams": {{
      "command": "./bms-diagrams-backend",
      "args": ["mcp"]
    }}
  }}
}}
```
"#, base_url = base_url),

        "instructions": INSTRUCTIONS,

        "api": {
            "base_url": base_url,
            "endpoints": [
                { "method": "GET",    "path": "/info",              "description": "This endpoint — full server info for AI agents" },
                { "method": "GET",    "path": "/api/components",    "description": "Component catalog: node types, protocols, port kinds, statuses" },
                { "method": "GET",    "path": "/api/skills",        "description": "Skills: pre-built workflows and recipes for common tasks" },
                { "method": "GET",    "path": "/api/diagrams",      "description": "List all diagrams [{id, name}]" },
                { "method": "POST",   "path": "/api/diagrams",      "description": "Create diagram. Body: {name: string}. Returns {id, name}" },
                { "method": "GET",    "path": "/api/diagrams/:id",  "description": "Get a specific diagram by ID (full state)" },
                { "method": "PUT",    "path": "/api/diagrams/:id",  "description": "Replace a diagram. Body: full Diagram object" },
                { "method": "DELETE", "path": "/api/diagrams/:id",  "description": "Delete a diagram (cannot delete last)" },
                { "method": "GET",    "path": "/api/active",        "description": "Get active diagram ID: {id: string}" },
                { "method": "PUT",    "path": "/api/active",        "description": "Switch active diagram. Body: {id: string}" },
                { "method": "GET",    "path": "/api/diagram",       "description": "Get active diagram (full state with nodes, cables, zoneLines)" },
                { "method": "PUT",    "path": "/api/diagram",       "description": "Replace active diagram state. Body: {nodes, cables, zoneLines}" },
                { "method": "GET",    "path": "/api/nodes",         "description": "List nodes in active diagram" },
                { "method": "POST",   "path": "/api/nodes",         "description": "Add node. Body: BmsNode (id can be empty for auto-gen)" },
                { "method": "GET",    "path": "/api/nodes/:id",     "description": "Get a node by ID" },
                { "method": "PATCH",  "path": "/api/nodes/:id",     "description": "Update node fields. Body: {x?, y?, label?, type?, tag?, model?, address?, status?, color?, icon?}" },
                { "method": "DELETE", "path": "/api/nodes/:id",     "description": "Delete node (also removes connected cables)" },
                { "method": "GET",    "path": "/api/cables",        "description": "List cables in active diagram" },
                { "method": "POST",   "path": "/api/cables",        "description": "Add cable. Body: Cable (id can be empty for auto-gen)" },
                { "method": "DELETE", "path": "/api/cables/:id",    "description": "Delete a cable" },
            ],
        },

        "mcp_tools": [
            { "name": "get_instructions",     "description": "Full data model, layout guidelines, and examples" },
            { "name": "get_skills",           "description": "Pre-built workflows and recipes for common BMS diagram tasks" },
            { "name": "list_components",       "description": "Available node types, protocols, port kinds, statuses with defaults" },
            { "name": "list_diagrams",         "description": "List all diagrams" },
            { "name": "create_diagram",        "description": "Create a new empty diagram" },
            { "name": "delete_diagram",        "description": "Delete a diagram by ID" },
            { "name": "rename_diagram",        "description": "Rename a diagram" },
            { "name": "switch_diagram",        "description": "Switch active diagram" },
            { "name": "duplicate_diagram",     "description": "Copy an existing diagram" },
            { "name": "get_active_diagram_id", "description": "Get current active diagram ID and name" },
            { "name": "get_diagram",           "description": "Get active diagram state (nodes, cables, zones)" },
            { "name": "list_nodes",            "description": "List all nodes in active diagram" },
            { "name": "add_node",              "description": "Add equipment node with ports" },
            { "name": "move_node",             "description": "Move a node to new position" },
            { "name": "remove_node",           "description": "Remove node and its cables" },
            { "name": "rename_node",           "description": "Rename a node" },
            { "name": "update_node",           "description": "Update node fields: label, tag, model, address, status, color, icon" },
            { "name": "add_cable",             "description": "Connect two ports with a cable" },
            { "name": "remove_cable",          "description": "Remove a cable" },
            { "name": "clear_diagram",         "description": "Remove all nodes and cables from active diagram" },
            { "name": "add_zone_line",         "description": "Add a floor/level divider line" },
            { "name": "update_zone_line",      "description": "Update zone line properties" },
            { "name": "remove_zone_line",      "description": "Remove a zone line" },
            { "name": "list_zone_lines",       "description": "List all zone lines" },
        ],

        "components": catalog::full_catalog_json(),
    })
}
