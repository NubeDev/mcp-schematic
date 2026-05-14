pub mod instructions;
pub mod skills;
mod tools;

use crate::state::SharedState;

#[derive(Clone)]
pub struct BmsMcpServer {
    pub(crate) state: SharedState,
}

impl BmsMcpServer {
    pub fn new(state: SharedState) -> Self {
        Self { state }
    }
}

/// Start an MCP-over-SSE server on `port`.
/// Clients connect to `GET /sse` and send messages to `POST /message`.
/// This is a long-running task; call with `tokio::spawn`.
pub async fn serve_mcp_sse(state: SharedState, port: u16) -> anyhow::Result<()> {
    use std::net::SocketAddr;
    use rmcp::transport::sse_server::{SseServer, SseServerConfig};
    use tokio_util::sync::CancellationToken;

    let addr: SocketAddr = format!("127.0.0.1:{port}").parse()?;
    eprintln!("[bms-diagrams] MCP SSE server on http://{addr}/sse");

    let server = SseServer::serve_with_config(SseServerConfig {
        bind: addr,
        sse_path: "/sse".to_string(),
        post_path: "/message".to_string(),
        ct: CancellationToken::new(),
    })
    .await?;

    server.with_service(move || BmsMcpServer::new(state.clone())).cancelled().await;
    Ok(())
}
