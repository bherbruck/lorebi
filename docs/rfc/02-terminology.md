# Section 2: Terminology

## 2.1 Conventions

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in RFC 2119.

## 2.2 Definitions

### Core Concepts

**Lore**
: Domain knowledge encoded in markdown files that provides Claude with context about organizational terminology, metrics, business rules, and data locations. Lore files are read-only at runtime and are typically version-controlled.

**Data Source**
: A configured connection to external data, either as a live proxy (direct database connection), an extracted table (scheduled refresh into DuckDB), or a file reference (Parquet, CSV, JSON read on demand).

**Dashboard**
: A saved Mosaic specification that defines one or more visualizations, their data queries, and interactive behaviors. Dashboards are persisted as JSON files.

**Mosaic Specification (Mosaic Spec)**
: A declarative JSON document conforming to the Mosaic schema that defines visualizations, data sources, and interactions. See [Appendix B](./appendix-b-mosaic-schema.md).

**MCP (Model Context Protocol)**
: A protocol for exposing tools to language models. LoreBI implements an MCP server that exposes query, dashboard, and metadata tools to Claude.

### Data Layer

**Live Connection**
: A data source type where queries are proxied directly to an external database (Postgres, MySQL, SQL Server) via DuckDB's `ATTACH` mechanism. Data is always current but incurs network latency and source database load.

**Extract (Table)**
: A data source type where data is periodically copied from an external source into a DuckDB native table. Queries are fast but data may be stale based on refresh schedule.

**Extract (File)**
: A data source type where data is stored in files (Parquet, CSV, JSON) and queried via DuckDB's `read_parquet()`, `read_csv()`, or `read_json()` functions. Files may be updated by external ETL processes.

**View**
: A named SQL query registered in DuckDB that abstracts underlying data sources. Views provide a stable interface even when underlying sources change.

### System Components

**Query Engine**
: The DuckDB instance embedded in LoreBI that executes all SQL queries against configured data sources.

**Bun Server**
: The Bun-based HTTP server that hosts the API, MCP endpoints, and serves the frontend static files.

**Frontend**
: The React-based web application that renders Mosaic specifications and provides dashboard management UI.

### User Roles

**End User**
: A person who asks questions through Claude or views dashboards through the web interface. End users do not configure data sources or write lore.

**Data Engineer**
: A person who configures data sources, writes lore files, and maintains the LoreBI deployment.

**Administrator**
: A person who manages deployment, monitors system health, and handles access control.

## 2.3 Abbreviations

| Abbreviation | Expansion |
|--------------|-----------|
| API | Application Programming Interface |
| BI | Business Intelligence |
| CLI | Command Line Interface |
| CSV | Comma-Separated Values |
| DuckDB | An embedded analytical database |
| ETL | Extract, Transform, Load |
| HMR | Hot Module Replacement |
| HTTP | Hypertext Transfer Protocol |
| JSON | JavaScript Object Notation |
| MCP | Model Context Protocol |
| REST | Representational State Transfer |
| SQL | Structured Query Language |
| SSE | Server-Sent Events |
| SSR | Server-Side Rendering |
| URL | Uniform Resource Locator |

## 2.4 Notational Conventions

### Code Examples

Code examples are presented in fenced code blocks with language identifiers:

```typescript
// TypeScript example
const result = db.query("SELECT * FROM sales");
```

```sql
-- SQL example
SELECT site, SUM(tons) FROM production GROUP BY site;
```

```json
{
  "type": "object",
  "description": "JSON example"
}
```

### File Paths

File paths are presented in monospace and use forward slashes regardless of operating system:

- `/app/lore/fertilizer-ops.md`
- `/data/extracts/sales.parquet`

### Placeholders

Placeholders in examples are indicated with angle brackets:

- `<database-host>` - Replace with actual database hostname
- `<table-name>` - Replace with actual table name

### Optional Elements

Optional elements in syntax descriptions are enclosed in square brackets:

```
ATTACH '<connection-string>' AS <alias> [READ_ONLY];
```
