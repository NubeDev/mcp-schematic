use axum::{
    Json, Router,
    extract::State,
    http::StatusCode,
    routing::{delete, get, post},
};
use serde::Deserialize;
use tower_http::cors::CorsLayer;

use crate::state::SharedState;
use crate::types::{BmsNode, Cable, CableEndpoint, Diagram, DiagramMeta, DiagramState};

pub fn router(state: SharedState) -> Router {
    Router::new()
        // Diagram CRUD
        .route("/api/diagrams", get(list_diagrams).post(create_diagram))
        .route("/api/diagrams/{id}", get(get_diagram_by_id).put(replace_diagram_by_id).delete(delete_diagram))
        // Active diagram
        .route("/api/active", get(get_active_id).put(set_active_id))
        // Shortcut: active diagram state (backward-compat)
        .route("/api/diagram", get(get_active_diagram).put(replace_active_diagram))
        // Nodes/cables on active diagram
        .route("/api/nodes", get(list_nodes).post(add_node))
        .route("/api/nodes/{id}", get(get_node).patch(update_node).delete(delete_node))
        .route("/api/cables", get(list_cables).post(add_cable))
        .route("/api/cables/{id}", delete(delete_cable).patch(update_cable))
        // Bulk resize nodes by type
        .route("/api/nodes/resize-by-type", post(resize_by_type))
        // Component catalog + info
        .route("/api/components", get(get_components))
        .route("/api/skills", get(get_skills).put(put_skills))
        .route("/info", get(get_info))
        .layer(CorsLayer::permissive())
        .with_state(state)
}

// --- Diagram CRUD ---

async fn list_diagrams(State(s): State<SharedState>) -> Json<Vec<DiagramMeta>> {
    let state = s.read().unwrap();
    let mut list: Vec<DiagramMeta> = state.diagrams.values()
        .map(|d| DiagramMeta { id: d.id.clone(), name: d.name.clone() })
        .collect();
    list.sort_by(|a, b| a.name.cmp(&b.name));
    Json(list)
}

#[derive(Deserialize)]
struct CreateDiagram {
    name: String,
}

async fn create_diagram(
    State(s): State<SharedState>,
    Json(body): Json<CreateDiagram>,
) -> (StatusCode, Json<DiagramMeta>) {
    let id = uuid::Uuid::new_v4().to_string();
    let diagram = Diagram {
        id: id.clone(),
        name: body.name.clone(),
        state: DiagramState { nodes: vec![], cables: vec![], zone_lines: vec![] },
    };
    {
        s.write().unwrap().diagrams.insert(id.clone(), diagram);
    }
    s.read().unwrap().save();
    (StatusCode::CREATED, Json(DiagramMeta { id, name: body.name }))
}

async fn get_diagram_by_id(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<Json<Diagram>, StatusCode> {
    let state = s.read().unwrap();
    state.diagrams.get(&id).cloned().map(Json).ok_or(StatusCode::NOT_FOUND)
}

async fn replace_diagram_by_id(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
    Json(body): Json<Diagram>,
) -> Result<StatusCode, StatusCode> {
    {
        let mut state = s.write().unwrap();
        let diagram = state.diagrams.get_mut(&id).ok_or(StatusCode::NOT_FOUND)?;
        diagram.name = body.name;
        diagram.state = body.state;
    }
    s.read().unwrap().save();
    Ok(StatusCode::OK)
}

async fn delete_diagram(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> StatusCode {
    let mut state = s.write().unwrap();
    if state.diagrams.len() <= 1 {
        return StatusCode::BAD_REQUEST; // can't delete last diagram
    }
    let result = if state.diagrams.remove(&id).is_some() {
        if state.active_id == id {
            state.active_id = state.diagrams.keys().next().unwrap().clone();
        }
        StatusCode::OK
    } else {
        StatusCode::NOT_FOUND
    };
    drop(state);
    s.read().unwrap().save();
    result
}

// --- Active diagram ---

#[derive(serde::Serialize, Deserialize)]
struct ActiveId {
    id: String,
}

async fn get_active_id(State(s): State<SharedState>) -> Json<ActiveId> {
    Json(ActiveId { id: s.read().unwrap().active_id.clone() })
}

async fn set_active_id(
    State(s): State<SharedState>,
    Json(body): Json<ActiveId>,
) -> Result<StatusCode, StatusCode> {
    {
        let mut state = s.write().unwrap();
        if state.diagrams.contains_key(&body.id) {
            state.active_id = body.id;
        } else {
            return Err(StatusCode::NOT_FOUND);
        }
    }
    s.read().unwrap().save();
    Ok(StatusCode::OK)
}

// --- Active diagram shortcuts (backward-compatible) ---

async fn get_active_diagram(State(s): State<SharedState>) -> Result<Json<Diagram>, StatusCode> {
    let state = s.read().unwrap();
    state.active().cloned().map(Json).ok_or(StatusCode::NOT_FOUND)
}

async fn replace_active_diagram(
    State(s): State<SharedState>,
    Json(diagram_state): Json<DiagramState>,
) -> StatusCode {
    let result = {
        let mut state = s.write().unwrap();
        if let Some(d) = state.active_mut() {
            d.state = diagram_state;
            StatusCode::OK
        } else {
            StatusCode::NOT_FOUND
        }
    };
    if result == StatusCode::OK { s.read().unwrap().save(); }
    result
}

// --- Node/cable ops on active diagram ---

async fn list_nodes(State(s): State<SharedState>) -> Result<Json<Vec<BmsNode>>, StatusCode> {
    let state = s.read().unwrap();
    Ok(Json(state.active().ok_or(StatusCode::NOT_FOUND)?.state.nodes.clone()))
}

async fn get_node(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<Json<BmsNode>, StatusCode> {
    let state = s.read().unwrap();
    let d = state.active().ok_or(StatusCode::NOT_FOUND)?;
    d.state.nodes.iter().find(|n| n.id == id).cloned().map(Json).ok_or(StatusCode::NOT_FOUND)
}

async fn add_node(
    State(s): State<SharedState>,
    Json(node): Json<BmsNode>,
) -> Result<(StatusCode, Json<BmsNode>), StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let node = if node.id.is_empty() {
        BmsNode { id: uuid::Uuid::new_v4().to_string(), ..node }
    } else {
        node
    };
    let result = node.clone();
    d.state.nodes.push(node);
    drop(state);
    s.read().unwrap().save();
    Ok((StatusCode::CREATED, Json(result)))
}

async fn update_node(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
    Json(patch): Json<serde_json::Value>,
) -> Result<Json<BmsNode>, StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let node = d.state.nodes.iter_mut().find(|n| n.id == id).ok_or(StatusCode::NOT_FOUND)?;
    if let Some(x) = patch.get("x").and_then(|v| v.as_f64()) { node.x = x; }
    if let Some(y) = patch.get("y").and_then(|v| v.as_f64()) { node.y = y; }
    if let Some(label) = patch.get("label").and_then(|v| v.as_str()) { node.label = label.to_string(); }
    if let Some(t) = patch.get("type").and_then(|v| v.as_str()) { node.node_type = t.to_string(); }
    // Forward any other fields into the extra map (tag, model, address, status, color, icon, …)
    if let Some(w) = patch.get("w").and_then(|v| v.as_f64()) {
        node.extra.insert("w".to_string(), serde_json::Value::from(w));
    }
    if let Some(h) = patch.get("h").and_then(|v| v.as_f64()) {
        node.extra.insert("h".to_string(), serde_json::Value::from(h));
    }
    for key in ["tag", "model", "address", "status", "color", "icon"] {
        if let Some(v) = patch.get(key) {
            node.extra.insert(key.to_string(), v.clone());
        }
    }
    let result = node.clone();
    drop(state);
    s.read().unwrap().save();
    Ok(Json(result))
}

async fn delete_node(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<StatusCode, StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let before = d.state.nodes.len();
    d.state.nodes.retain(|n| n.id != id);
    d.state.cables.retain(|c| c.from.node_id != id && c.to.node_id != id);
    let shrunk = d.state.nodes.len() < before;
    drop(state);
    if shrunk { s.read().unwrap().save(); Ok(StatusCode::OK) } else { Err(StatusCode::NOT_FOUND) }
}

async fn list_cables(State(s): State<SharedState>) -> Result<Json<Vec<Cable>>, StatusCode> {
    let state = s.read().unwrap();
    Ok(Json(state.active().ok_or(StatusCode::NOT_FOUND)?.state.cables.clone()))
}

async fn add_cable(
    State(s): State<SharedState>,
    Json(cable): Json<Cable>,
) -> Result<(StatusCode, Json<Cable>), StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let cable = if cable.id.is_empty() {
        Cable { id: uuid::Uuid::new_v4().to_string(), ..cable }
    } else {
        cable
    };
    let result = cable.clone();
    d.state.cables.push(cable);
    drop(state);
    s.read().unwrap().save();
    Ok((StatusCode::CREATED, Json(result)))
}

#[derive(Deserialize)]
struct CablePatch {
    protocol: Option<String>,
    label: Option<Option<String>>,
    from: Option<CableEndpoint>,
    to: Option<CableEndpoint>,
    waypoints: Option<Option<Vec<crate::types::Waypoint>>>,
}

async fn update_cable(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
    Json(patch): Json<CablePatch>,
) -> Result<Json<Cable>, StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let cable = d.state.cables.iter_mut().find(|c| c.id == id).ok_or(StatusCode::NOT_FOUND)?;
    if let Some(p) = patch.protocol { cable.protocol = p; }
    if let Some(l) = patch.label { cable.label = l; }
    if let Some(f) = patch.from { cable.from = f; }
    if let Some(t) = patch.to { cable.to = t; }
    if let Some(w) = patch.waypoints { cable.waypoints = w; }
    let result = cable.clone();
    drop(state);
    s.read().unwrap().save();
    Ok(Json(result))
}

async fn delete_cable(
    State(s): State<SharedState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<StatusCode, StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let before = d.state.cables.len();
    d.state.cables.retain(|c| c.id != id);
    let shrunk = d.state.cables.len() < before;
    drop(state);
    if shrunk { s.read().unwrap().save(); Ok(StatusCode::OK) } else { Err(StatusCode::NOT_FOUND) }
}

// --- Bulk resize by type ---

#[derive(Deserialize)]
struct ResizeByType {
    #[serde(rename = "type")]
    node_type: String,
    w: Option<f64>,
    h: Option<f64>,
}

async fn resize_by_type(
    State(s): State<SharedState>,
    Json(body): Json<ResizeByType>,
) -> Result<Json<Vec<BmsNode>>, StatusCode> {
    let mut state = s.write().unwrap();
    let d = state.active_mut().ok_or(StatusCode::NOT_FOUND)?;
    let mut updated = vec![];
    for node in d.state.nodes.iter_mut() {
        if node.node_type == body.node_type {
            if let Some(w) = body.w {
                node.extra.insert("w".to_string(), serde_json::Value::from(w));
            }
            if let Some(h) = body.h {
                node.extra.insert("h".to_string(), serde_json::Value::from(h));
            }
            updated.push(node.clone());
        }
    }
    drop(state);
    s.read().unwrap().save();
    Ok(Json(updated))
}

// --- Component catalog ---

async fn get_components() -> Json<serde_json::Value> {
    Json(crate::catalog::full_catalog_json())
}

async fn get_skills() -> String {
    crate::mcp::skills::load_skills()
}

async fn put_skills(body: String) -> Result<String, (StatusCode, String)> {
    crate::mcp::skills::save_skills(&body)
        .map(|_| "ok".to_string())
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))
}

async fn get_info() -> Json<serde_json::Value> {
    Json(crate::info::build_info("http://localhost:3020"))
}
