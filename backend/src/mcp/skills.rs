use std::path::PathBuf;

/// Resolve the skills file path. Looks next to the executable's ancestor
/// `backend/skills.md`, falling back to `./skills.md` in the cwd.
pub fn skills_path() -> PathBuf {
    // Try relative to the cargo manifest / workspace root
    let candidates = [
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("skills.md"),
        PathBuf::from("skills.md"),
        PathBuf::from("backend/skills.md"),
    ];
    for c in &candidates {
        if c.exists() {
            return c.clone();
        }
    }
    // Default: next to Cargo.toml
    candidates[0].clone()
}

pub fn load_skills() -> String {
    let path = skills_path();
    std::fs::read_to_string(&path).unwrap_or_else(|_| {
        format!("(no skills file found at {})", path.display())
    })
}

pub fn save_skills(content: &str) -> Result<(), String> {
    let path = skills_path();
    std::fs::write(&path, content)
        .map_err(|e| format!("failed to write {}: {e}", path.display()))
}
