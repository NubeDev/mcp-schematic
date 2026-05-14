use crate::types::{Diagram, DiagramState};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, RwLock};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
struct PersistedState {
    active_id: String,
    diagrams: HashMap<String, Diagram>,
}

/// Maps diagram ID → Diagram. The active_id tracks which diagram is "current".
#[derive(Debug, Clone)]
pub struct AppState {
    pub diagrams: HashMap<String, Diagram>,
    pub active_id: String,
    /// If set, the state is saved to this file after every mutation.
    pub persist_path: Option<PathBuf>,
}

impl AppState {
    pub fn active(&self) -> Option<&Diagram> {
        self.diagrams.get(&self.active_id)
    }
    pub fn active_mut(&mut self) -> Option<&mut Diagram> {
        let id = self.active_id.clone();
        self.diagrams.get_mut(&id)
    }
    /// Persist diagrams + active_id to disk. Silent on error.
    pub fn save(&self) {
        if let Some(path) = &self.persist_path {
            let ps = PersistedState {
                active_id: self.active_id.clone(),
                diagrams: self.diagrams.clone(),
            };
            if let Ok(json) = serde_json::to_string_pretty(&ps) {
                let _ = std::fs::write(path, json);
            }
        }
    }
}

pub type SharedState = Arc<RwLock<AppState>>;

/// Build state from a data file if it exists, otherwise fall back to the
/// bundled default diagram JSON. If `path` is provided the state will be
/// saved back to that file after every mutation.
pub fn load_or_default(path: Option<PathBuf>) -> AppState {
    // Try loading from persisted file first.
    if let Some(ref p) = path {
        if p.exists() {
            if let Ok(content) = std::fs::read_to_string(p) {
                if let Ok(ps) = serde_json::from_str::<PersistedState>(&content) {
                    return AppState {
                        diagrams: ps.diagrams,
                        active_id: ps.active_id,
                        persist_path: path,
                    };
                }
            }
        }
    }
    // Fall back to bundled default.
    let state: DiagramState = serde_json::from_str(include_str!("default_diagram.json"))
        .expect("invalid default diagram JSON");
    let id = "default".to_string();
    let diagram = Diagram {
        id: id.clone(),
        name: "Default BMS Diagram".to_string(),
        state,
    };
    let mut diagrams = HashMap::new();
    diagrams.insert(id.clone(), diagram);
    AppState { diagrams, active_id: id, persist_path: path }
}

#[allow(dead_code)]
pub fn default_state() -> AppState {
    load_or_default(None)
}
