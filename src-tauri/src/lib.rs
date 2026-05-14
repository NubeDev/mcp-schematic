use std::sync::{Arc, RwLock};

const API_PORT: u16 = 3020;
const MCP_SSE_PORT: u16 = 3021;

fn spawn_backend() {
    std::thread::spawn(|| {
        let rt = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .expect("failed to build tokio runtime for backend");

        rt.block_on(async {
            let data_file = std::env::current_dir()
                .unwrap_or_default()
                .join("diagrams.json");
            eprintln!("[bms-diagrams] Data file: {}", data_file.display());
            let shared = Arc::new(RwLock::new(
                bms_diagrams_backend::load_or_default(Some(data_file)),
            ));
            let app = bms_diagrams_backend::router(shared.clone());

            let api_addr = format!("127.0.0.1:{API_PORT}");
            let listener = match tokio::net::TcpListener::bind(&api_addr).await {
                Ok(l) => {
                    eprintln!("[bms-diagrams] API on http://{api_addr}");
                    l
                }
                Err(e) => {
                    eprintln!("[bms-diagrams] failed to bind {api_addr}: {e} (already running?)");
                    return;
                }
            };

            eprintln!("[bms-diagrams] MCP SSE on http://127.0.0.1:{MCP_SSE_PORT}/sse");
            tokio::join!(
                async { axum::serve(listener, app).await.ok(); },
                async { bms_diagrams_backend::serve_mcp_sse(shared, MCP_SSE_PORT).await.ok(); },
            );
        });
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    spawn_backend();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
