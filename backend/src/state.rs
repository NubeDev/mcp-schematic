use crate::types::{Diagram, DiagramState};
use std::collections::HashMap;
use std::sync::{Arc, RwLock};

/// Maps diagram ID → Diagram. The active_id tracks which diagram is "current".
#[derive(Debug, Clone)]
pub struct AppState {
    pub diagrams: HashMap<String, Diagram>,
    pub active_id: String,
}

impl AppState {
    pub fn active(&self) -> Option<&Diagram> {
        self.diagrams.get(&self.active_id)
    }
    pub fn active_mut(&mut self) -> Option<&mut Diagram> {
        let id = self.active_id.clone();
        self.diagrams.get_mut(&id)
    }
}

pub type SharedState = Arc<RwLock<AppState>>;

pub fn default_state() -> AppState {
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
    AppState { diagrams, active_id: id }
}
