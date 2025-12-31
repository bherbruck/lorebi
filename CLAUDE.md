# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LoreBI is a conversational business intelligence system that enables natural language querying of organizational data. It combines:
- **Lore System**: Markdown-based documentation stored per-data-source that helps Claude understand terminology, metrics, and data relationships
- **Data Layer**: DuckDB as an embedded universal query engine for heterogeneous data sources
- **Visualization Layer**: Mosaic-based interactive dashboards
- **MCP Server**: Model Context Protocol interface for Claude integration via SSE at `/mcp`

## Commands

```bash
bun install          # Install dependencies
bun dev              # Start dev server with HMR (port 3000)
bun start            # Start production server (NODE_ENV=production)
bun build            # Build for production (outputs to dist/)
bunx shadcn add ...  # Add shadcn/ui components
```

### Build Options

The build script (`build.ts`) accepts CLI flags:
```bash
bun build --outdir=dist --minify --sourcemap=linked --external=react,react-dom
bun build --help     # Show all available options
```

## Architecture

### Server Entry Point

`src/index.ts` - Bun server using native `Bun.serve()` routes API:
- `/*` - Serves frontend (imports `src/index.html` directly via Bun's HTML imports)
- `/api/*` - REST API endpoints
- `/mcp` - MCP interface via Server-Sent Events (planned)

### Frontend Entry Point

`src/frontend.tsx` → `src/app.tsx` - React 19 SPA with HMR support via `import.meta.hot`

### Key Architectural Decisions

- **Single-container deployment**: Bun serves both API and frontend
- **DuckDB embedded**: Analytics database runs in-process, not as a separate service
- **MCP over SSE**: Claude communicates via Server-Sent Events at `/mcp`
- **File-based storage**: Dashboards stored as JSON files, lore as Markdown field in `lorebi.sources` table

### Planned Directory Structure (from RFC)

```
/lore                # Domain knowledge Markdown files
/config              # datasources.yaml, views.sql
/dashboards          # Saved Mosaic JSON specs
/data                # Parquet/CSV data files
```

### DuckDB Schema Design

System tables live in `lorebi` schema, user data in `main` or custom schemas:
- `lorebi.sources` - Data source configs with `lore` TEXT field for documentation
- `lorebi.dashboards` - Saved Mosaic specs
- `lorebi.logs` - Audit log

## Conventions

### File Naming
- Use `kebab-case` for all `.js`, `.ts`, and `.tsx` file names

### Bun APIs
Use Bun APIs instead of Node.js equivalents:
- `Bun.serve()` with routes API (not Express)
- `bun:sqlite` for SQLite
- `Bun.file()` for file I/O
- HTML imports for frontend bundling (not Vite)

### Path Aliases
`@/*` maps to `./src/*` (configured in tsconfig.json)

## Frontend Stack

- React 19 with TypeScript
- Tailwind CSS v4 with tw-animate-css
- shadcn/ui components (new-york style, Radix primitives)
- Lucide React icons
- Jotai for state management

### Component Registries

shadcn components can be added from multiple registries (see `components.json`):
- Default shadcn/ui
- `@ai-elements` - AI SDK components from registry.ai-sdk.dev
- `@kibo-ui` - Kibo UI components from kibo-ui.com

Components use `cn()` utility from `src/lib/utils.ts` for className merging.

## MCP Servers

This project has MCP servers configured in `.mcp.json`:

- **ai-elements**: HTTP MCP server at `registry.ai-sdk.dev/api/mcp` - provides AI SDK component information
- **shadcn**: Command MCP server (`npx shadcn@latest mcp`) - helps with shadcn/ui component installation and configuration

These servers provide Claude Code with tools to explore available components and assist with adding them to the project.

## RFC Documentation

Design specs in `docs/rfc/` define the system architecture. Key files:
- `03-architecture.md` - System components, DuckDB schema, data flow diagrams
- `05-lore-system.md` - How documentation is stored per-source and used by Claude
- `06-query-engine.md` - DuckDB integration patterns and read-only enforcement
- `07-mcp-interface.md` - MCP tool definitions (query, list_tables, dashboards)
- `08-visualization.md` - Mosaic specification format
