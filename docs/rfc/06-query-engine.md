# Section 6: Query Engine

## 6.1 Overview

DuckDB serves as the query engine for LoreBI. It provides:

- Embedded operation (no separate database process)
- Analytical query performance (columnar, vectorized)
- External database connectivity (Postgres, MySQL, SQL Server)
- Direct file querying (Parquet, CSV, JSON)
- Standard SQL with analytical extensions

## 6.2 Initialization

### 6.2.1 Startup Sequence

On server startup, LoreBI MUST initialize DuckDB in the following order:

1. **Create connection**: In-memory or file-based per configuration
2. **Load extensions**: Install required extensions
3. **Attach databases**: Process live connections from datasources.yaml
4. **Create source views**: Process file sources and extract tables
5. **Execute views.sql**: Create computed/filtered views

### 6.2.2 Connection Modes

| Mode | Configuration | Use Case |
|------|--------------|----------|
| In-memory | `database: ":memory:"` | Stateless, extracts refreshed each startup |
| File-based | `database: "/data/lorebi.db"` | Persistent extracts, faster restart |

### 6.2.3 Required Extensions

LoreBI MUST load the following DuckDB extensions:

```sql
INSTALL postgres;
LOAD postgres;

INSTALL mysql;
LOAD mysql;

-- SQL Server requires ODBC
INSTALL odbc;
LOAD odbc;
```

## 6.3 Query Execution

### 6.3.1 API Endpoint

```
POST /api/query
Content-Type: application/json

{
  "sql": "SELECT site, SUM(tons) FROM production GROUP BY site",
  "params": {}
}
```

Response:
```json
{
  "columns": ["site", "sum(tons)"],
  "types": ["VARCHAR", "DOUBLE"],
  "rows": [
    ["Site A", 1250.5],
    ["Site B", 980.3]
  ],
  "rowCount": 2,
  "executionTime": 45
}
```

### 6.3.2 Query Wrapper

```typescript
// src/db.ts

import { DuckDBInstance } from '@duckdb/node-api';

let instance: DuckDBInstance;
let connection: any;

export async function initDb() {
  instance = await DuckDBInstance.create(process.env.DATABASE_PATH || ':memory:');
  connection = await instance.connect();
  
  // Initialize lorebi schema
  await connection.run('CREATE SCHEMA IF NOT EXISTS lorebi');
  // ... create tables
}

export interface QueryResult {
  columns: string[];
  types: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
}

export async function query(sql: string): Promise<QueryResult> {
  const start = performance.now();
  const reader = await connection.runAndReadAll(sql);
  const end = performance.now();
  
  const columns = reader.columnNames();
  const types = reader.columnTypes().map(t => t.toString());
  const rows = reader.getRows();
  
  return {
    columns,
    types,
    rows,
    rowCount: rows.length,
    executionTime: Math.round(end - start),
  };
}

export async function stream(sql: string) {
  return connection.run(sql);
}
```

### 6.3.3 Parameterized Queries

LoreBI SHOULD support parameterized queries to prevent SQL injection:

```typescript
export async function queryWithParams(
  sql: string, 
  params: Record<string, any>
): Promise<QueryResult> {
  const prepared = await connection.prepare(sql);
  // Bind parameters
  for (const [key, value] of Object.entries(params)) {
    prepared.bind(key, value);
  }
  return prepared.query();
}
```

Usage:
```sql
SELECT * FROM sales WHERE region = $region AND date >= $start_date
```

```json
{
  "sql": "SELECT * FROM sales WHERE region = $region AND date >= $start_date",
  "params": {
    "region": "Midwest",
    "start_date": "2025-01-01"
  }
}
```

## 6.4 Query Constraints

### 6.4.1 Timeout

Queries SHOULD be subject to a configurable timeout:

```typescript
const QUERY_TIMEOUT_MS = parseInt(process.env.QUERY_TIMEOUT_MS || '30000');

export async function queryWithTimeout(sql: string): Promise<QueryResult> {
  return Promise.race([
    query(sql),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Query timeout')), QUERY_TIMEOUT_MS)
    )
  ]);
}
```

### 6.4.2 Row Limits

LoreBI SHOULD enforce a maximum row limit for queries:

```typescript
const MAX_ROWS = parseInt(process.env.MAX_QUERY_ROWS || '10000');

export function queryWithLimit(sql: string): QueryResult {
  // Wrap query with LIMIT if not already present
  const limitedSql = sql.toLowerCase().includes('limit') 
    ? sql 
    : `${sql} LIMIT ${MAX_ROWS}`;
  return query(limitedSql);
}
```

### 6.4.3 Read-Only Enforcement

LoreBI SHOULD reject write operations:

```typescript
const WRITE_KEYWORDS = ['INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER', 'TRUNCATE'];

export function validateReadOnly(sql: string): void {
  const upperSql = sql.toUpperCase().trim();
  for (const keyword of WRITE_KEYWORDS) {
    if (upperSql.startsWith(keyword)) {
      throw new Error(`Write operations not allowed: ${keyword}`);
    }
  }
}
```

> **Note:** This is a basic check. For stronger guarantees, use DuckDB's `READ_ONLY` mode.

## 6.5 Metadata Queries

### 6.5.1 List Tables

```
GET /api/tables
```

Response:
```json
{
  "tables": [
    {"name": "production_daily", "type": "VIEW"},
    {"name": "sales_history", "type": "TABLE"},
    {"name": "dealers", "type": "VIEW"}
  ]
}
```

Implementation:
```sql
SELECT table_name as name, table_type as type
FROM information_schema.tables
WHERE table_schema = 'main'
ORDER BY table_name;
```

### 6.5.2 Describe Table

```
GET /api/tables/:name
```

Response:
```json
{
  "name": "production_daily",
  "type": "VIEW",
  "columns": [
    {"name": "site", "type": "VARCHAR", "nullable": true},
    {"name": "date", "type": "DATE", "nullable": true},
    {"name": "product", "type": "VARCHAR", "nullable": true},
    {"name": "tons", "type": "DOUBLE", "nullable": true}
  ]
}
```

Implementation:
```sql
DESCRIBE <table_name>;
```

### 6.5.3 Sample Data

```
GET /api/tables/:name/sample?limit=10
```

Implementation:
```sql
SELECT * FROM <table_name> LIMIT 10;
```

## 6.6 Error Handling

### 6.6.1 Error Response Format

```json
{
  "error": {
    "code": "QUERY_ERROR",
    "message": "Catalog Error: Table 'foo' does not exist",
    "details": {
      "sql": "SELECT * FROM foo",
      "position": 14
    }
  }
}
```

### 6.6.2 Error Codes

| Code | Description |
|------|-------------|
| `QUERY_ERROR` | SQL syntax or semantic error |
| `TIMEOUT_ERROR` | Query exceeded timeout |
| `CONNECTION_ERROR` | External database unreachable |
| `PERMISSION_ERROR` | Write operation attempted |
| `VALIDATION_ERROR` | Invalid input |

## 6.7 Performance Considerations

### 6.7.1 Query Caching

LoreBI MAY implement query result caching:

```typescript
const cache = new Map<string, {result: QueryResult, timestamp: number}>();
const CACHE_TTL_MS = 60000; // 1 minute

export function queryWithCache(sql: string): QueryResult {
  const cached = cache.get(sql);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.result;
  }
  
  const result = query(sql);
  cache.set(sql, {result, timestamp: Date.now()});
  return result;
}
```

### 6.7.2 Connection Pooling

DuckDB supports multiple connections for concurrent queries. LoreBI SHOULD use a connection pool for handling concurrent requests:

```typescript
const POOL_SIZE = parseInt(process.env.DB_POOL_SIZE || '4');
const connections = Array.from({length: POOL_SIZE}, () => db.connect());
let nextConn = 0;

export function getConnection() {
  const conn = connections[nextConn];
  nextConn = (nextConn + 1) % POOL_SIZE;
  return conn;
}
```
