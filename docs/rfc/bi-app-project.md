# LoreBI

**A conversational BI tool powered by Claude, DuckDB, and Mosaic**

## Stack

- **Runtime**: Bun
- **Backend**: Hono (lightweight, fast)
- **Database**: DuckDB via `@evan/duckdb`
- **Frontend**: React + Vite + Mosaic
- **Protocol**: MCP (Model Context Protocol)
- **Container**: Single image, ~150MB

## Overview

LoreBI lets users ask questions about their data in natural language. Claude interprets questions using embedded domain knowledge ("lore"), queries data via DuckDB, and generates interactive Mosaic dashboards that can be saved and reused.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                   SOURCE SYSTEMS                                    │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬────────────┤
│                 │                 │                 │                 │            │
│   Postgres      │   SQL Server    │   MySQL         │   PLC/SCADA     │  Files     │
│   (ERP, CRM)    │   (Legacy)      │   (App DBs)     │   (CSV dumps)   │  (Parquet) │
│                 │                 │                 │                 │            │
└────────┬────────┴────────┬────────┴────────┬────────┴────────┬────────┴──────┬─────┘
         │                 │                 │                 │               │
         └─────────────────┴─────────────────┴─────────────────┴───────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                     │
│                        DuckDB  (Universal Data Source Layer)                        │
│                                                                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                                                                              │   │
│  │                         DATA SOURCE TYPES                                    │   │
│  │                      (like Tableau's model)                                  │   │
│  │                                                                              │   │
│  │  ┌────────────────────────────────────────────────────────────────────────┐ │   │
│  │  │  TYPE 1: LIVE CONNECTION (Proxy)                                       │ │   │
│  │  │  ─────────────────────────────────                                     │ │   │
│  │  │  Queries pass through to source DB in real-time                        │ │   │
│  │  │                                                                        │ │   │
│  │  │  ATTACH 'postgres:host=erp.local dbname=prod' AS erp;                  │ │   │
│  │  │  ATTACH 'sqlserver:server=mssql.local;database=feed' AS feed_db;       │ │   │
│  │  │                                                                        │ │   │
│  │  │  CREATE VIEW inventory AS SELECT * FROM erp.inventory;                 │ │   │
│  │  │  CREATE VIEW orders_7d AS SELECT * FROM erp.orders                     │ │   │
│  │  │    WHERE order_date >= CURRENT_DATE - INTERVAL '7 days';               │ │   │
│  │  │                                                                        │ │   │
│  │  │  Use when: Real-time matters, data changes frequently                  │ │   │
│  │  │  ✓ Always fresh     ✗ Network latency     ✗ Load on source DB          │ │   │
│  │  └────────────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                              │   │
│  │  ┌────────────────────────────────────────────────────────────────────────┐ │   │
│  │  │  TYPE 2: EXTRACT TO INTERNAL TABLES (Scheduled)                        │ │   │
│  │  │  ─────────────────────────────────────────────                         │ │   │
│  │  │  Data copied into DuckDB native storage on schedule                    │ │   │
│  │  │                                                                        │ │   │
│  │  │  -- Refresh: daily at 2am                                              │ │   │
│  │  │  CREATE OR REPLACE TABLE sales_history AS                              │ │   │
│  │  │    SELECT * FROM erp.sales WHERE sale_date >= '2020-01-01';            │ │   │
│  │  │                                                                        │ │   │
│  │  │  -- Refresh: hourly                                                    │ │   │
│  │  │  CREATE OR REPLACE TABLE production_today AS                           │ │   │
│  │  │    SELECT * FROM feed_db.production WHERE date = CURRENT_DATE;         │ │   │
│  │  │                                                                        │ │   │
│  │  │  Use when: Heavy analytics, complex joins, historical data             │ │   │
│  │  │  ✓ Fast queries     ✓ No source load     ✗ Staleness (schedule-based)  │ │   │
│  │  └────────────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                              │   │
│  │  ┌────────────────────────────────────────────────────────────────────────┐ │   │
│  │  │  TYPE 3: EXTRACT TO FILES (Parquet/CSV)                                │ │   │
│  │  │  ─────────────────────────────────────                                 │ │   │
│  │  │  Data exported to files, queried via read_parquet/read_csv             │ │   │
│  │  │                                                                        │ │   │
│  │  │  -- ETL job writes /data/extracts/sales_2025.parquet                   │ │   │
│  │  │  CREATE VIEW sales AS                                                  │ │   │
│  │  │    SELECT * FROM read_parquet('/data/extracts/sales_*.parquet');       │ │   │
│  │  │                                                                        │ │   │
│  │  │  -- PLC dumps CSV every hour to /data/production/                      │ │   │
│  │  │  CREATE VIEW production AS                                             │ │   │
│  │  │    SELECT * FROM read_csv('/data/production/*.csv', header=true);      │ │   │
│  │  │                                                                        │ │   │
│  │  │  Use when: Sharing data, versioning, offline access, external sources  │ │   │
│  │  │  ✓ Portable/shareable   ✓ Versionable   ✓ Works offline                │ │   │
│  │  └────────────────────────────────────────────────────────────────────────┘ │   │
│  │                                                                              │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                     │
│  All types exposed as unified views/tables — Claude sees one consistent interface   │
│                                                                                     │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                          │
                                          │ SQL queries
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                     │
│                              MCP Server                                             │
│                                                                                     │
│   Tools:                                                                            │
│   ├── query(sql)           Execute SQL, return results                             │
│   ├── list_tables()        Show available views                                    │
│   ├── describe(table)      Get schema                                              │
│   ├── save_dashboard()     Persist Mosaic spec                                     │
│   ├── list_dashboards()    List saved specs                                        │
│   └── load_dashboard()     Retrieve spec                                           │
│                                                                                     │
└─────────────────────────────────────────┬───────────────────────────────────────────┘
                                          │
                                          │ MCP Protocol
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                     │
│                                   Claude                                            │
│                                                                                     │
│   ┌───────────────────────────────────────────────────────────────────────────┐    │
│   │                                                                           │    │
│   │                           Lore (Skills)                                   │    │
│   │                                                                           │    │
│   │   /skills/fertilizer-ops.md     /skills/feed-mill.md                     │    │
│   │   ┌─────────────────────┐       ┌─────────────────────┐                  │    │
│   │   │ • Products: 4-3-2,  │       │ • Mill capacity     │                  │    │
│   │   │   crumbles, raw     │       │ • Formulation codes │                  │    │
│   │   │ • Metrics: tons out,│       │ • Ingredient specs  │                  │    │
│   │   │   shrink, uptime    │       │ • Equipment names   │                  │    │
│   │   │ • Seasonality       │       │ • Batch terminology │                  │    │
│   │   │ • Table mappings    │       │ • Table mappings    │                  │    │
│   │   └─────────────────────┘       └─────────────────────┘                  │    │
│   │                                                                           │    │
│   │   /skills/data-dictionary.md    /skills/dealer-network.md                │    │
│   │   ┌─────────────────────┐       ┌─────────────────────┐                  │    │
│   │   │ • All table schemas │       │ • Territory defs    │                  │    │
│   │   │ • Field definitions │       │ • Pricing tiers     │                  │    │
│   │   │ • Join keys         │       │ • Key accounts      │                  │    │
│   │   │ • Common queries    │       │ • Seasonal patterns │                  │    │
│   │   └─────────────────────┘       └─────────────────────┘                  │    │
│   │                                                                           │    │
│   └───────────────────────────────────────────────────────────────────────────┘    │
│                                                                                     │
│   User: "How did turf dealers perform vs ag dealers in Q4?"                        │
│                                                                                     │
│   Claude:                                                                           │
│     1. Reads lore → understands dealer types, "perform" = revenue      │
│     2. Queries via MCP → SELECT dealer_type, sum(revenue) ... GROUP BY ...         │
│     3. Generates Mosaic spec → comparison bar chart with filters                   │
│                                                                                     │
└─────────────────────────────────────────┬───────────────────────────────────────────┘
                                          │
                                          │ Mosaic Spec (JSON)
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                     │
│                              Mosaic Visualization                                   │
│                                                                                     │
│   ┌─────────────────────────────────────────────────────────────────────────────┐  │
│   │                                                                             │  │
│   │   ┌─────────────────────────┐    ┌──────────────────────────────────────┐  │  │
│   │   │                         │    │                                      │  │  │
│   │   │   ████  Turf: $2.1M     │    │    ──●────●────●────●──  Turf       │  │  │
│   │   │   ██    Ag: $890K       │    │    ──○────○────○────○──  Ag         │  │  │
│   │   │                         │    │    Oct   Nov   Dec   Jan            │  │  │
│   │   │   Revenue by Type       │    │    Monthly Trend                    │  │  │
│   │   │                         │    │                                      │  │  │
│   │   └─────────────────────────┘    └──────────────────────────────────────┘  │  │
│   │                                                                             │  │
│   │   ┌─────────────────────────────────────────────────────────────────────┐  │  │
│   │   │  Filter: [All Regions ▼]  [All Products ▼]  [Date Range: Q4 2025]  │  │  │
│   │   └─────────────────────────────────────────────────────────────────────┘  │  │
│   │                                                                             │  │
│   │                              [ 💾 Save Dashboard ]                          │  │
│   │                                                                             │  │
│   └─────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                     │
└─────────────────────────────────────────┬───────────────────────────────────────────┘
                                          │
                                          │ Save
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                     │
│                              /dashboards  (Persistence)                             │
│                                                                                     │
│   dealer-performance-q4.json                                                        │
│   production-by-site.json                                                           │
│   inventory-levels.json                                                             │
│   margin-analysis.json                                                              │
│                                                                                     │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow Summary

```
   Source DBs           DuckDB Layer              Claude                    Output
  ────────────────────────────────────────────────────────────────────────────────────

  Postgres    ─┬─►  Live Connection  ───┐                              
  SQL Server  ─┤    (proxy queries)     │                              
  MySQL       ─┘                        │                              
                                        ├──►  MCP Server  ──►  Claude  ──►  Mosaic
  ETL Jobs    ────►  Internal Tables  ──┤                    + Tribal      Dashboard
                     (scheduled)        │                    Knowledge           
                                        │                              
  Files       ────►  read_parquet()  ───┘                              
  (CSV/Parquet)      read_csv()                                        
```

## Core Components

### 1. Data Sources (DuckDB)

DuckDB acts as a universal data source layer (like Tableau's data source model). Three connection types:

| Type | Method | Refresh | Best For |
|------|--------|---------|----------|
| **Live** | `ATTACH 'postgres:...'` | Real-time | Current inventory, recent orders |
| **Extract (Table)** | `CREATE TABLE AS SELECT...` | Scheduled (cron) | Historical analytics, heavy queries |
| **Extract (File)** | `read_parquet()`, `read_csv()` | On file change | Shared data, PLC dumps, versioned snapshots |

**Data Source Configuration** (`/config/datasources.yaml`):

```yaml
sources:
  # Live connections
  - name: erp_live
    type: live
    connection: "postgres:host=erp.local dbname=prod user=readonly"
    views:
      - name: current_inventory
        query: SELECT * FROM inventory
      - name: open_orders
        query: SELECT * FROM orders WHERE status = 'open'

  # Scheduled extracts to internal tables  
  - name: sales_history
    type: extract_table
    connection: "postgres:host=erp.local dbname=prod"
    schedule: "0 2 * * *"  # daily at 2am
    query: SELECT * FROM sales WHERE sale_date >= '2020-01-01'

  # File-based sources
  - name: production
    type: file
    path: "/data/production/*.csv"
    format: csv
    # Refreshes automatically when files change

  - name: dealer_master
    type: file  
    path: "/data/extracts/dealers.parquet"
    format: parquet
```

### 2. Tribal Knowledge (Skills)

Markdown files that teach Claude about your domain:

```
/skills/
  fertilizer-ops.md     # Products, processes, metrics
  feed-mill.md          # Formulations, equipment, capacities
  dealer-network.md     # Territories, pricing, relationships
  data-dictionary.md    # Table schemas, field meanings
```

Example content:

```markdown
# Fertilizer Operations

## Products
- **4-3-2 Pellets**: Our flagship product. NPK ratio 4-3-2.
- **Crumbles**: Broken pellets, sold at discount for ag use.
- **Raw compost**: Unprocessed, bulk sales only.

## Key Metrics
- **Tons out**: Finished product shipped (not produced)
- **Shrink**: Moisture loss during processing, target <15%
- **Uptime**: Hours running / hours scheduled

## Seasonality
- Peak: March-June (turf), Sept-Oct (ag)
- Slow: July-Aug, Dec-Feb

## Data Locations
| Metric | Table | Notes |
|--------|-------|-------|
| Daily production | `production_daily` | By site, line, product |
| Shipments | `shipments` | Join to `dealers` for territory |
| Inventory | `inventory_current` | Snapshot, refreshed hourly |
```

### 3. MCP Server

Exposes DuckDB and dashboard storage to Claude:

**Tools:**

| Tool | Purpose |
|------|---------|
| `query(sql)` | Execute SQL against DuckDB |
| `list_tables()` | Show available views/tables |
| `describe(table)` | Get schema for a table |
| `save_dashboard(name, spec)` | Persist a Mosaic spec |
| `list_dashboards()` | List saved dashboards |
| `load_dashboard(name)` | Retrieve a saved spec |

### 4. Mosaic Visualization

Claude generates Mosaic specs for interactive dashboards:

```json
{
  "meta": {
    "title": "Production by Site",
    "created": "2025-12-27",
    "description": "Daily production with site filter"
  },
  "data": {
    "production": "SELECT date, site, tons FROM production_daily"
  },
  "vconcat": [
    {
      "plot": [
        {
          "mark": "barY",
          "data": { "from": "production" },
          "x": "site",
          "y": { "sum": "tons" },
          "fill": "site"
        }
      ]
    },
    {
      "plot": [
        {
          "mark": "lineY",
          "data": { "from": "production" },
          "x": "date",
          "y": { "sum": "tons" },
          "stroke": "site"
        }
      ]
    },
    {
      "input": "menu",
      "from": "production", 
      "column": "site",
      "label": "Filter by Site"
    }
  ]
}
```

### 5. App Shell

Minimal React app that renders Mosaic specs:

```
/app
  /src
    App.tsx           # Main shell
    MosaicViewer.tsx  # Renders specs
    Sidebar.tsx       # Dashboard list
    ChatPanel.tsx     # Claude conversation (optional)
  /public
  package.json
```

## User Flow

```
1. User asks: "How did Site A perform vs Site B last quarter?"

2. Claude:
   - Reads lore to understand "perform" = tons out
   - Queries DuckDB: SELECT site, month, sum(tons)...
   - Generates Mosaic spec with comparison chart

3. User sees interactive visualization

4. User: "Save this as 'Q4 Site Comparison'"

5. Claude calls save_dashboard("q4-site-comparison", spec)

6. Dashboard persists, appears in sidebar for future use
```

## File Structure

```
/lorebi
  package.json
  bunfig.toml
  Dockerfile
  docker-compose.yaml
  
  /src
    index.ts              # Hono server + MCP endpoints
    db.ts                 # DuckDB connection wrapper
    mcp.ts                # MCP tool definitions
    dashboards.ts         # Save/load dashboard specs
    
  /lore                   # Domain knowledge markdown
    fertilizer-ops.md
    feed-mill.md
    data-dictionary.md
    
  /config
    datasources.yaml      # Data source definitions
    views.sql             # DuckDB view bootstrap
    
  /frontend               # React + Mosaic
    /src
      App.tsx
      MosaicViewer.tsx
      Sidebar.tsx
    index.html
    vite.config.ts
    
  /dashboards             # Saved Mosaic specs (persisted)
    production-overview.json
    dealer-performance.json
    
  /data                   # Data files (mounted volume)
    /production
    /erp
    /master
```

## Getting Started

### Prerequisites

- Bun 1.1+
- Docker (for containerized deployment)
- Claude API access or Claude.ai with MCP

### 1. Install dependencies

```bash
bun install
```

### 2. Set up data views

```bash
# Test your views locally
bun run db:init
```

### 3. Run dev server

```bash
bun run dev
```

### 4. Build container

```bash
docker build -t lorebi .
docker run -p 3000:3000 -v ./data:/data lorebi
```

### 5. Connect Claude

In Claude.ai settings, add MCP server:
```json
{
  "mcpServers": {
    "lorebi": {
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

### 6. Start asking questions

> "What were our top 5 dealers by volume last month?"

> "Show me production trends by site with a filter for product type"

> "Compare this quarter's margin to last year"

## Code Snippets

### `src/index.ts` - Main server

```typescript
import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import { db } from './db';
import { mcpHandler } from './mcp';

const app = new Hono();

// Serve frontend
app.use('/*', serveStatic({ root: './frontend/dist' }));

// MCP endpoint (SSE)
app.all('/mcp/*', mcpHandler);

// REST API (optional, for direct access)
app.post('/api/query', async (c) => {
  const { sql } = await c.req.json();
  const result = db.query(sql);
  return c.json(result);
});

app.get('/api/tables', (c) => {
  const tables = db.query("SHOW TABLES");
  return c.json(tables);
});

export default {
  port: 3000,
  fetch: app.fetch,
};
```

### `src/db.ts` - DuckDB wrapper

```typescript
import { open } from '@evan/duckdb';

const db = open(':memory:');
const conn = db.connect();

// Load views on startup
const viewsSql = await Bun.file('./config/views.sql').text();
conn.exec(viewsSql);

export const query = (sql: string) => {
  return conn.query(sql);
};

export const stream = (sql: string) => {
  return conn.stream(sql);
};

export const describe = (table: string) => {
  return conn.query(`DESCRIBE ${table}`);
};

export const tables = () => {
  return conn.query("SHOW TABLES").map(r => r.name);
};
```

### `src/mcp.ts` - MCP tools

```typescript
import { query, tables, describe } from './db';
import * as dashboards from './dashboards';

export const tools = {
  query: {
    description: "Execute SQL against the data warehouse",
    parameters: { sql: { type: "string" } },
    handler: ({ sql }: { sql: string }) => query(sql),
  },
  
  list_tables: {
    description: "List available tables and views",
    parameters: {},
    handler: () => tables(),
  },
  
  describe_table: {
    description: "Get schema for a table",
    parameters: { table: { type: "string" } },
    handler: ({ table }: { table: string }) => describe(table),
  },
  
  save_dashboard: {
    description: "Save a Mosaic dashboard spec",
    parameters: {
      name: { type: "string" },
      spec: { type: "object" },
    },
    handler: ({ name, spec }) => dashboards.save(name, spec),
  },
  
  list_dashboards: {
    description: "List saved dashboards",
    parameters: {},
    handler: () => dashboards.list(),
  },
  
  load_dashboard: {
    description: "Load a saved dashboard by name",
    parameters: { name: { type: "string" } },
    handler: ({ name }) => dashboards.load(name),
  },
};
```

### `Dockerfile`

```dockerfile
FROM oven/bun:1.1-alpine

WORKDIR /app

# Install deps
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile

# Copy source
COPY . .

# Build frontend
RUN bun run build:frontend

# DuckDB data volume
VOLUME /data

EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
```

### `docker-compose.yaml`

```yaml
services:
  lorebi:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./lore:/app/lore:ro
      - ./config:/app/config:ro
      - ./dashboards:/app/dashboards
      - ./data:/data
    environment:
      - POSTGRES_URL=postgres://user:pass@host/db  # For live connections
```

## Next Steps

1. **Define your lore** - Start with one domain, document the terms, metrics, and data locations
2. **Set up DuckDB views** - Point at your existing data exports
3. **Build MCP server** - Start with just `query` and `list_tables`
4. **Add Mosaic rendering** - Simple React app that takes specs
5. **Add persistence** - Save/load dashboard specs to filesystem or SQLite
6. **Iterate** - Add more lore as you discover gaps

## Open Questions

- [ ] Auth model for multi-user?
- [ ] Version control for dashboard specs?
- [ ] Scheduled refresh for certain views?
- [ ] Export to PNG/PDF for reports?
