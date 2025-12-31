# Section 3: Architecture

## 3.1 Overview

LoreBI is a single-container application consisting of the following components:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              LoreBI Container                               │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                           Bun Server                                  │  │
│  │                                                                       │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   Routes    │  │     MCP     │  │  Dashboard  │  │   Static    │  │  │
│  │  │  /api/*     │  │   /mcp/*    │  │    Store    │  │   Assets    │  │  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └─────────────┘  │  │
│  │         │                │                │                          │  │
│  │         └────────────────┼────────────────┘                          │  │
│  │                          │                                           │  │
│  │                          ▼                                           │  │
│  │                   ┌─────────────┐                                    │  │
│  │                   │   DuckDB    │                                    │  │
│  │                   │  (embedded) │                                    │  │
│  │                   └──────┬──────┘                                    │  │
│  │                          │                                           │  │
│  └──────────────────────────┼───────────────────────────────────────────┘  │
│                             │                                              │
│  ┌──────────────────────────┼───────────────────────────────────────────┐  │
│  │                     File System                                      │  │
│  │                          │                                           │  │
│  │  ┌─────────┐  ┌─────────┴─────────┐  ┌─────────────┐  ┌───────────┐ │  │
│  │  │  /lore  │  │      /data        │  │ /dashboards │  │  /config  │ │  │
│  │  │   .md   │  │  .parquet/.csv    │  │    .json    │  │   .yaml   │ │  │
│  │  └─────────┘  └───────────────────┘  └─────────────┘  └───────────┘ │  │
│  │                                                                      │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ Network
                                      ▼
                    ┌─────────────────────────────────┐
                    │        External Systems         │
                    │                                 │
                    │  Postgres │ MySQL │ SQL Server  │
                    │                                 │
                    └─────────────────────────────────┘
```

## 3.2 DuckDB Schema

LoreBI uses a dedicated `lorebi` schema for system tables, keeping user data separate:

```
lorebi                  # Reserved for LoreBI system tables
├── sources             # Data source configurations
├── dashboards          # Saved Mosaic specs
└── logs                # Audit log

main                    # Default user schema
├── production_daily    # User view
├── dealers             # User view
└── ...

[user schemas]          # Users can create their own
├── sales.*
├── production.*
└── ...
```

### 3.2.1 System Tables

```sql
-- Initialize LoreBI schema
CREATE SCHEMA IF NOT EXISTS lorebi;

-- Data source configurations (user-created, editable via UI/Claude)
CREATE TABLE lorebi.sources (
  name VARCHAR PRIMARY KEY,
  type VARCHAR NOT NULL,      -- 'live', 'extract_table', 'extract_file', 'external_file'
  connection VARCHAR,         -- Connection string
  query TEXT,                 -- Source query for extracts
  schedule VARCHAR,           -- Cron expression
  format VARCHAR,             -- 'parquet', 'csv' for file extracts
  path VARCHAR,               -- Output path for file extracts
  options JSON,
  lore TEXT,                  -- Markdown documentation for this source
  created_at TIMESTAMP DEFAULT now(),
  created_by VARCHAR,         -- 'ui', 'claude', or user ID
  last_refresh TIMESTAMP,
  last_error TEXT
);

-- Saved dashboards (Mosaic specs)
CREATE TABLE lorebi.dashboards (
  name VARCHAR PRIMARY KEY,
  title VARCHAR NOT NULL,
  description TEXT,
  spec JSON NOT NULL,         -- Mosaic specification
  tags VARCHAR[],
  created_at TIMESTAMP DEFAULT now(),
  created_by VARCHAR,
  modified_at TIMESTAMP,
  modified_by VARCHAR
);

-- Audit log (optional)
CREATE TABLE lorebi.logs (
  id INTEGER PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT now(),
  event_type VARCHAR,         -- 'query', 'refresh', 'error'
  details JSON
);
```

### 3.2.2 User Data Organization

Users can organize their data however they want:

```sql
-- Default: everything in main schema
CREATE VIEW production_daily AS SELECT * FROM read_parquet('/data/production/*.parquet');

-- Or use schemas for project separation
CREATE SCHEMA sales;
CREATE VIEW sales.orders AS SELECT * FROM read_parquet('/data/sales/orders.parquet');
CREATE VIEW sales.customers AS ...;

CREATE SCHEMA production;
CREATE VIEW production.daily AS ...;
```

### 3.2.3 Discovery

Claude discovers available data by querying `information_schema`, excluding LoreBI internals:

```sql
SELECT table_schema, table_name, table_type 
FROM information_schema.tables 
WHERE table_schema NOT IN ('lorebi', 'information_schema', 'pg_catalog')
ORDER BY table_schema, table_name;
```

## 3.6 Component Responsibilities

### 3.6.1 Bun Server

The Bun server is the primary runtime process. It:

- MUST serve HTTP requests on a configurable port (default: 3000)
- MUST implement the routes defined in [Section 7](./07-mcp-interface.md)
- MUST serve static frontend assets from the built frontend directory
- MUST initialize DuckDB on startup
- SHOULD support graceful shutdown on SIGTERM
- MAY support hot module replacement in development mode

**Implementation**: Native `Bun.serve()` with the routes API.

### 3.6.2 DuckDB (Query Engine)

DuckDB is the embedded analytical database. It:

- MUST be initialized in-memory or with a persistent file based on configuration
- MUST execute SQL queries from API and MCP endpoints
- MUST support attaching external databases (Postgres, MySQL, SQL Server)
- MUST support reading Parquet, CSV, and JSON files
- SHOULD load configured views on startup
- MAY cache query results based on configuration

**Implementation**: `@duckdb/node-api` (official DuckDB Node bindings).

### 3.6.3 MCP Server

The MCP server exposes tools to Claude. It:

- MUST implement the tools defined in [Section 7](./07-mcp-interface.md)
- MUST communicate via Server-Sent Events (SSE)
- MUST handle concurrent tool calls
- SHOULD return structured errors for invalid queries

**Implementation**: Custom SSE endpoint at `/mcp`.

### 3.6.4 Dashboard Store

The dashboard store manages saved Mosaic specifications. It:

- MUST persist dashboards as JSON files in a configured directory
- MUST support create, read, update, delete operations
- MUST validate specifications against the Mosaic schema
- SHOULD support listing dashboards with metadata

**Implementation**: File-based storage in `/dashboards`.

### 3.6.5 Frontend

The frontend is a React single-page application. It:

- MUST render Mosaic specifications as interactive visualizations
- MUST provide dashboard management UI (list, view, delete)
- MUST communicate with the backend via REST API
- SHOULD support responsive layouts
- MAY support dark mode

**Implementation**: React + Vite + Mosaic, built and served as static files.

## 3.6 Data Flow

### 3.6.1 Query Flow (via Claude)

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  User   │     │ Claude  │     │   MCP   │     │ DuckDB  │     │ Source  │
└────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
     │               │               │               │               │
     │  Question     │               │               │               │
     ├──────────────►│               │               │               │
     │               │               │               │               │
     │               │  query(sql)   │               │               │
     │               ├──────────────►│               │               │
     │               │               │               │               │
     │               │               │  Execute SQL  │               │
     │               │               ├──────────────►│               │
     │               │               │               │               │
     │               │               │               │  Proxy/Read   │
     │               │               │               ├──────────────►│
     │               │               │               │               │
     │               │               │               │◄──────────────┤
     │               │               │               │    Results    │
     │               │               │◄──────────────┤               │
     │               │               │    Results    │               │
     │               │◄──────────────┤               │               │
     │               │    Results    │               │               │
     │               │               │               │               │
     │               │ Generate Mosaic Spec          │               │
     │               │               │               │               │
     │◄──────────────┤               │               │               │
     │  Visualization│               │               │               │
     │               │               │               │               │
```

### 3.6.2 Query Flow (Direct API)

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│Frontend │     │   API   │     │ DuckDB  │     │ Source  │
└────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
     │               │               │               │
     │ POST /api/query               │               │
     ├──────────────►│               │               │
     │               │               │               │
     │               │  Execute SQL  │               │
     │               ├──────────────►│               │
     │               │               │               │
     │               │               │  Proxy/Read   │
     │               │               ├──────────────►│
     │               │               │               │
     │               │               │◄──────────────┤
     │               │◄──────────────┤               │
     │               │    Results    │               │
     │◄──────────────┤               │               │
     │  JSON Results │               │               │
     │               │               │               │
```

## 3.6 File System Layout

LoreBI expects the following directory structure:

```
/app                          # Application root
├── src/                      # Source code
│   ├── index.ts             # Server entry point
│   ├── db.ts                # DuckDB wrapper
│   ├── mcp.ts               # MCP handler
│   └── dashboards.ts        # Dashboard store
├── frontend/                 # Frontend source
│   ├── src/
│   │   ├── App.tsx
│   │   └── ...
│   └── dist/                # Built frontend (generated)
├── lore/                    # Lore files (mounted volume)
│   ├── domain-a.md
│   └── domain-b.md
├── config/                  # Configuration (mounted volume)
│   ├── datasources.yaml
│   └── views.sql
├── dashboards/              # Saved dashboards (mounted volume)
│   └── *.json
└── data/                    # Data files (mounted volume)
    ├── extracts/
    └── imports/
```

## 3.6 Runtime Requirements

### 3.6.1 Minimum Requirements

- Bun 1.1+
- 512MB RAM (minimum), 2GB+ recommended
- 1 CPU core (minimum), 2+ recommended

### 3.6.2 Network Requirements

- Outbound access to attached databases (if using live connections)
- Inbound access on configured HTTP port

### 3.6.3 Storage Requirements

- Persistent storage for `/dashboards` (if saving dashboards)
- Persistent storage for `/data` (if using file-based extracts)
- Read access to `/lore` and `/config`
