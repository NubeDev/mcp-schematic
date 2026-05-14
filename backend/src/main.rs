use bms_diagrams_backend::{api, mcp, serve_mcp_sse, state};

use clap::{Parser, Subcommand};
use std::path::PathBuf;
use std::sync::{Arc, RwLock};

#[derive(Parser)]
#[command(name = "bms-diagrams", about = "BMS Diagrams backend + MCP server")]
struct Cli {
    #[command(subcommand)]
    command: Option<Command>,
}

#[derive(Subcommand)]
enum Command {
    /// Run as MCP server over stdio (for AI tool clients)
    Mcp,
    /// Run HTTP API server + MCP-over-SSE server (default)
    Serve {
        #[arg(short, long, default_value = "3020")]
        port: u16,
        /// MCP SSE port (default: API port + 1)
        #[arg(long)]
        mcp_port: Option<u16>,
        /// JSON file to load/save diagram state (auto-saved on every change)
        #[arg(long, value_name = "FILE")]
        data_file: Option<PathBuf>,
    },
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();
    match cli.command.unwrap_or(Command::Serve { port: 3020, mcp_port: None, data_file: None }) {
        Command::Mcp => {
            let app_state = state::load_or_default(Some(PathBuf::from("diagrams.json")));
            let shared: state::SharedState = Arc::new(RwLock::new(app_state));
            let server = mcp::BmsMcpServer::new(shared);
            let transport = rmcp::transport::io::stdio();
            rmcp::ServiceExt::serve(server, transport).await?;
        }
        Command::Serve { port, mcp_port, data_file } => {
            let data_file = data_file.unwrap_or_else(|| PathBuf::from("diagrams.json"));
            eprintln!("Data file: {}", data_file.display());
            let app_state = state::load_or_default(Some(data_file));
            let shared: state::SharedState = Arc::new(RwLock::new(app_state));
            let mcp_port = mcp_port.unwrap_or(port + 1);
            let app = api::router(shared.clone());
            let listener = tokio::net::TcpListener::bind(format!("0.0.0.0:{port}")).await?;
            eprintln!("BMS Diagrams API on http://localhost:{port}");
            eprintln!("BMS Diagrams MCP SSE on http://localhost:{mcp_port}/sse");
            let mcp_handle = tokio::spawn(serve_mcp_sse(shared, mcp_port));
            axum::serve(listener, app).await?;
            mcp_handle.abort();
        }
    }

    Ok(())
}
