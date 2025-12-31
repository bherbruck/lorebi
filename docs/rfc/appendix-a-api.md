# Appendix A: API Reference

## A.1 Overview

This appendix provides a complete reference for LoreBI's HTTP API.

## A.2 Base URL

All endpoints are relative to the server base URL:

```
http://localhost:3000
```

## A.3 Authentication

If authentication is enabled, include the token in the `Authorization` header:

```
Authorization: Bearer <token>
```

## A.4 Query Endpoints

### POST /api/query

Execute a SQL query.

**Request:**
```json
{
  "sql": "SELECT * FROM production LIMIT 10"
}
```

**Response (200):**
```json
{
  "columns": ["site", "date", "tons"],
  "types": ["VARCHAR", "DATE", "DOUBLE"],
  "rows": [
    ["Site A", "2025-12-30", 125.5],
    ["Site B", "2025-12-30", 98.3]
  ],
  "rowCount": 2,
  "executionTime": 45
}
```

**Response (400 - Invalid Query):**
```json
{
  "error": {
    "code": "QUERY_ERROR",
    "message": "Parser Error: syntax error at or near ..."
  }
}
```

**Response (403 - Write Operation):**
```json
{
  "error": {
    "code": "PERMISSION_ERROR",
    "message": "Write operations are not allowed"
  }
}
```

### GET /api/tables

List available tables and views.

**Response (200):**
```json
{
  "tables": [
    {"name": "production_daily", "type": "VIEW"},
    {"name": "sales_history", "type": "TABLE"},
    {"name": "dealers", "type": "VIEW"}
  ]
}
```

### GET /api/tables/:name

Get schema for a table.

**Response (200):**
```json
{
  "name": "production_daily",
  "type": "VIEW",
  "columns": [
    {"name": "site", "type": "VARCHAR", "nullable": true},
    {"name": "date", "type": "DATE", "nullable": true},
    {"name": "tons", "type": "DOUBLE", "nullable": true}
  ]
}
```

**Response (404):**
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Table 'foo' not found"
  }
}
```

### GET /api/tables/:name/sample

Get sample data from a table.

**Query Parameters:**
- `limit` (optional, default: 10, max: 100)

**Response (200):**
```json
{
  "columns": ["site", "date", "tons"],
  "rows": [
    ["Site A", "2025-12-30", 125.5]
  ]
}
```

## A.5 Dashboard Endpoints

### GET /api/dashboards

List all dashboards.

**Response (200):**
```json
{
  "dashboards": [
    {
      "name": "production-by-site",
      "title": "Production by Site",
      "description": "Daily production volumes",
      "created": "2025-12-30T10:00:00Z",
      "modified": "2025-12-31T14:30:00Z",
      "tags": ["production"]
    }
  ]
}
```

### GET /api/dashboards/:name

Get a dashboard by name.

**Response (200):**
```json
{
  "meta": {
    "name": "production-by-site",
    "title": "Production by Site",
    "created": "2025-12-30T10:00:00Z"
  },
  "spec": {
    "data": { ... },
    "vconcat": [ ... ]
  }
}
```

### POST /api/dashboards

Create a new dashboard.

**Request:**
```json
{
  "name": "new-dashboard",
  "title": "New Dashboard",
  "description": "Optional description",
  "tags": ["tag1", "tag2"],
  "spec": { ... }
}
```

**Response (201):**
```json
{
  "created": true,
  "name": "new-dashboard"
}
```

**Response (409 - Already Exists):**
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Dashboard 'new-dashboard' already exists"
  }
}
```

### PUT /api/dashboards/:name

Update an existing dashboard.

**Request:**
```json
{
  "title": "Updated Title",
  "spec": { ... }
}
```

**Response (200):**
```json
{
  "updated": true,
  "name": "new-dashboard",
  "modified": "2025-12-31T15:00:00Z"
}
```

### DELETE /api/dashboards/:name

Delete a dashboard.

**Response (200):**
```json
{
  "deleted": true,
  "name": "new-dashboard"
}
```

## A.6 Lore Endpoints

### GET /api/lore

List lore files.

**Response (200):**
```json
{
  "files": [
    {
      "name": "fertilizer-ops.md",
      "size": 4521,
      "modified": "2025-12-30T10:00:00Z"
    }
  ]
}
```

### GET /api/lore/:filename

Get lore file contents.

**Response (200):**
```
Content-Type: text/markdown

# Fertilizer Operations
...
```

## A.7 System Endpoints

### GET /health

Health check endpoint.

**Response (200 - Healthy):**
```json
{
  "status": "healthy",
  "version": "0.1.0",
  "uptime": 3600,
  "checks": {
    "database": "ok",
    "dashboards": "ok"
  }
}
```

**Response (503 - Unhealthy):**
```json
{
  "status": "unhealthy",
  "checks": {
    "database": "error: connection failed"
  }
}
```

### GET /ready

Readiness check endpoint.

**Response (200):** Empty body, server is ready.

**Response (503):** Server is not ready.

### GET /metrics (Optional)

Prometheus-format metrics.

**Response (200):**
```
# HELP lorebi_queries_total Total number of queries executed
# TYPE lorebi_queries_total counter
lorebi_queries_total 1234

# HELP lorebi_query_duration_seconds Query execution time
# TYPE lorebi_query_duration_seconds histogram
lorebi_query_duration_seconds_bucket{le="0.1"} 1000
lorebi_query_duration_seconds_bucket{le="1.0"} 1200
lorebi_query_duration_seconds_bucket{le="10.0"} 1234
```

## A.8 MCP Endpoint

### GET /mcp

Server-Sent Events endpoint for MCP communication.

**Headers:**
```
Accept: text/event-stream
```

**Response:**
```
Content-Type: text/event-stream

data: {"jsonrpc":"2.0","method":"tools/list","params":{"tools":[...]}}

```

### POST /mcp

Execute MCP tool calls.

**Request:**
```json
{
  "jsonrpc": "2.0",
  "id": "req-123",
  "method": "tools/call",
  "params": {
    "name": "query",
    "arguments": {
      "sql": "SELECT * FROM production"
    }
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": "req-123",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "[{\"site\":\"A\"}]"
      }
    ]
  }
}
```

## A.9 Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `QUERY_ERROR` | 400 | SQL syntax or semantic error |
| `VALIDATION_ERROR` | 400 | Invalid input |
| `PERMISSION_ERROR` | 403 | Write operation attempted |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource already exists |
| `TIMEOUT_ERROR` | 408 | Query timeout |
| `RATE_LIMIT` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
