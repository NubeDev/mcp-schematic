.PHONY: dev dev-backend dev-all mcp build build-backend lint preview install clean kill \
	tauri tauri-build \
	dist dist-linux dist-windows

# Output directory for cross-compiled executables
DIST_DIR := dist-bin

# Frontend dev server
dev:
	pnpm dev

# Rust backend API server
dev-backend:
	cargo run --manifest-path backend/Cargo.toml -- serve --data-file diagrams.json

# Backend + frontend together
dev-all: kill
	cargo run --manifest-path backend/Cargo.toml -- serve --data-file diagrams.json & pnpm dev; fuser -k 3020/tcp 3021/tcp 2>/dev/null || true

# MCP server (stdio)
mcp:
	cargo run --manifest-path backend/Cargo.toml -- mcp

# Build frontend
build:
	pnpm build

# Build backend (release)
build-backend:
	cargo build --manifest-path backend/Cargo.toml --release

# Build everything
build-all: build build-backend

# Lint frontend
lint:
	pnpm lint

# Preview production build
preview:
	pnpm preview

# Install frontend deps
install:
	pnpm install

# Clean build artifacts
clean:
	rm -rf dist node_modules/.vite $(DIST_DIR)
	cargo clean --manifest-path backend/Cargo.toml
	cargo clean --manifest-path src-tauri/Cargo.toml

# Kill processes on dev ports (3020, 3021, 1450)
kill:
	-fuser -k 3020/tcp 3021/tcp 1450/tcp 2>/dev/null || true

# Tauri desktop app (dev) — embeds the backend in-process, no separate cargo serve needed.
tauri:
	pnpm tauri dev

# Tauri desktop app (release bundle)
tauri-build:
	pnpm tauri build

# ---------------------------------------------------------------------------
# Docker-based cross-compile — no host deps needed, just `docker`.
#
#   make dist          # build both Linux + Windows binaries
#   make dist-linux    # Linux x86_64 ELF
#   make dist-windows  # Windows x86_64 .exe
#
# Binaries land in $(DIST_DIR)/.
# ---------------------------------------------------------------------------

dist: dist-linux dist-windows

dist-linux:
	@mkdir -p $(DIST_DIR)
	docker build -f docker/Dockerfile.linux --target linux-out -t bms-diagrams-linux-out .
	docker create --name bms-linux-tmp bms-diagrams-linux-out
	docker cp bms-linux-tmp:/out/bms-diagrams-linux-x64 $(DIST_DIR)/bms-diagrams-linux-x64
	docker cp bms-linux-tmp:/out/skills.md $(DIST_DIR)/skills.md
	docker rm bms-linux-tmp
	docker rmi bms-diagrams-linux-out
	@echo "→ $(DIST_DIR)/bms-diagrams-linux-x64"

dist-windows:
	@mkdir -p $(DIST_DIR)
	docker build -f docker/Dockerfile.windows --target windows-out -t bms-diagrams-windows-out .
	docker create --name bms-windows-tmp bms-diagrams-windows-out
	docker cp bms-windows-tmp:/out/bms-diagrams-windows-x64.exe $(DIST_DIR)/bms-diagrams-windows-x64.exe
	docker rm bms-windows-tmp
	docker rmi bms-diagrams-windows-out
	@echo "→ $(DIST_DIR)/bms-diagrams-windows-x64.exe"
