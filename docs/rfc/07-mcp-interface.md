# Section 7: MCP Interface

## 7.1 Overview

LoreBI implements a Model Context Protocol (MCP) server that exposes tools to Claude. This enables Claude to query data, manage dashboards, and access metadata through a structured interface.

## 7.2 Protocol

### 7.2.1 Transport

LoreBI MUST implement MCP over Server-Sent Events (SSE):

```
GET /mcp
Accept: text/event-stream
```

### 7.2.2 Message Format

MCP messages are JSON objects with the following structure:

**Request (from Claude):**
```json
{
  "jsonrpc": "2.0",
  "id": "req-123",
  "method": "tools/call",
  "params": {
    "name": "query",
    "arguments": {
      "sql": "SELECT * FROM production LIMIT 10"
    }
  }
}
```

**Response (to Claude):**
```json
{
  "jsonrpc": "2.0",
  "id": "req-123",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "[{\"site\":\"A\",\"tons\":100}]"
      }
    ]
  }
}
```

## 7.3 Tool Definitions

LoreBI MUST implement the following tools:

### 7.3.1 query

Execute SQL against the data warehouse.

**Definition:**
```json
{
  "name": "query",
  "description": "Execute a SQL query against the data warehouse. Returns results as JSON.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "sql": {
        "type": "string",
        "description": "The SQL query to execute"
      }
    },
    "required": ["sql"]
  }
}
```

**Example:**
```json
{
  "name": "query",
  "arguments": {
    "sql": "SELECT site, SUM(tons) as total FROM production GROUP BY site"
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "[{\"site\":\"Site A\",\"total\":1250.5},{\"site\":\"Site B\",\"total\":980.3}]"
    }
  ]
}
```

### 7.3.2 list_tables

List available tables and views.

**Definition:**
```json
{
  "name": "list_tables",
  "description": "List all available tables and views in the data warehouse.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": []
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "[{\"name\":\"production_daily\",\"type\":\"VIEW\"},{\"name\":\"dealers\",\"type\":\"VIEW\"}]"
    }
  ]
}
```

### 7.3.3 describe_table

Get schema information for a table.

**Definition:**
```json
{
  "name": "describe_table",
  "description": "Get column names and types for a specific table.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "table": {
        "type": "string",
        "description": "The name of the table to describe"
      }
    },
    "required": ["table"]
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text", 
      "text": "[{\"name\":\"site\",\"type\":\"VARCHAR\"},{\"name\":\"date\",\"type\":\"DATE\"},{\"name\":\"tons\",\"type\":\"DOUBLE\"}]"
    }
  ]
}
```

### 7.3.4 save_dashboard

Save a Mosaic dashboard specification.

**Definition:**
```json
{
  "name": "save_dashboard",
  "description": "Save a Mosaic visualization specification as a named dashboard.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "Unique name for the dashboard (used as filename)"
      },
      "spec": {
        "type": "object",
        "description": "Mosaic specification object"
      },
      "description": {
        "type": "string",
        "description": "Human-readable description of the dashboard"
      }
    },
    "required": ["name", "spec"]
  }
}
```

**Example:**
```json
{
  "name": "save_dashboard",
  "arguments": {
    "name": "production-by-site",
    "description": "Daily production volumes by site with date filter",
    "spec": {
      "meta": {"title": "Production by Site"},
      "data": {"production": "SELECT * FROM production_daily"},
      "vconcat": [...]
    }
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"saved\":true,\"name\":\"production-by-site\",\"path\":\"/dashboards/production-by-site.json\"}"
    }
  ]
}
```

### 7.3.5 list_dashboards

List saved dashboards.

**Definition:**
```json
{
  "name": "list_dashboards",
  "description": "List all saved dashboards with their metadata.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": []
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "[{\"name\":\"production-by-site\",\"description\":\"Daily production volumes by site\",\"created\":\"2025-12-30T10:00:00Z\"}]"
    }
  ]
}
```

### 7.3.6 load_dashboard

Load a saved dashboard specification.

**Definition:**
```json
{
  "name": "load_dashboard",
  "description": "Load a saved dashboard specification by name.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "Name of the dashboard to load"
      }
    },
    "required": ["name"]
  }
}
```

**Response:**
```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"meta\":{\"title\":\"Production by Site\"},\"data\":{...},\"vconcat\":[...]}"
    }
  ]
}
```

### 7.3.7 delete_dashboard

Delete a saved dashboard.

**Definition:**
```json
{
  "name": "delete_dashboard",
  "description": "Delete a saved dashboard by name.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "Name of the dashboard to delete"
      }
    },
    "required": ["name"]
  }
}
```

## 7.4 Implementation

### 7.4.1 Server Setup

```typescript
// src/mcp.ts

import { tools } from './tools';

export function mcpHandler(req: Request): Response {
  if (req.method === 'GET') {
    // SSE connection for receiving tool calls
    return new Response(
      new ReadableStream({
        start(controller) {
          // Send tool definitions
          const toolList = Object.values(tools).map(t => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema,
          }));
          
          controller.enqueue(
            `data: ${JSON.stringify({
              jsonrpc: "2.0",
              method: "tools/list",
              params: { tools: toolList }
            })}\n\n`
          );
        }
      }),
      {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        }
      }
    );
  }
  
  if (req.method === 'POST') {
    // Handle tool calls
    return handleToolCall(req);
  }
  
  return new Response('Method not allowed', { status: 405 });
}

async function handleToolCall(req: Request): Promise<Response> {
  const body = await req.json();
  const { id, method, params } = body;
  
  if (method !== 'tools/call') {
    return jsonResponse({ 
      jsonrpc: "2.0", 
      id, 
      error: { code: -32601, message: "Method not found" } 
    });
  }
  
  const tool = tools[params.name];
  if (!tool) {
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message: `Unknown tool: ${params.name}` }
    });
  }
  
  try {
    const result = await tool.handler(params.arguments);
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: JSON.stringify(result) }]
      }
    });
  } catch (error) {
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      error: { code: -32000, message: error.message }
    });
  }
}
```

### 7.4.2 Tool Implementations

```typescript
// src/tools.ts

import * as db from './db';
import * as dashboards from './dashboards';

export const tools = {
  query: {
    name: 'query',
    description: 'Execute a SQL query against the data warehouse.',
    inputSchema: {
      type: 'object',
      properties: {
        sql: { type: 'string', description: 'The SQL query to execute' }
      },
      required: ['sql']
    },
    handler: ({ sql }: { sql: string }) => {
      db.validateReadOnly(sql);
      return db.query(sql);
    }
  },
  
  list_tables: {
    name: 'list_tables',
    description: 'List all available tables and views.',
    inputSchema: { type: 'object', properties: {}, required: [] },
    handler: () => db.listTables()
  },
  
  describe_table: {
    name: 'describe_table',
    description: 'Get column names and types for a table.',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', description: 'Table name' }
      },
      required: ['table']
    },
    handler: ({ table }: { table: string }) => db.describeTable(table)
  },
  
  save_dashboard: {
    name: 'save_dashboard',
    description: 'Save a Mosaic dashboard specification.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        spec: { type: 'object' },
        description: { type: 'string' }
      },
      required: ['name', 'spec']
    },
    handler: ({ name, spec, description }) => 
      dashboards.save(name, spec, description)
  },
  
  list_dashboards: {
    name: 'list_dashboards',
    description: 'List saved dashboards.',
    inputSchema: { type: 'object', properties: {}, required: [] },
    handler: () => dashboards.list()
  },
  
  load_dashboard: {
    name: 'load_dashboard',
    description: 'Load a dashboard by name.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name']
    },
    handler: ({ name }) => dashboards.load(name)
  },
  
  delete_dashboard: {
    name: 'delete_dashboard',
    description: 'Delete a dashboard by name.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name']
    },
    handler: ({ name }) => dashboards.remove(name)
  }
};
```

## 7.5 Error Handling

### 7.5.1 Error Codes

| Code | Meaning |
|------|---------|
| -32700 | Parse error |
| -32600 | Invalid request |
| -32601 | Method not found |
| -32602 | Invalid params |
| -32603 | Internal error |
| -32000 | Application error (e.g., query error) |

### 7.5.2 Error Response Format

```json
{
  "jsonrpc": "2.0",
  "id": "req-123",
  "error": {
    "code": -32000,
    "message": "Query error: Table 'foo' does not exist",
    "data": {
      "sql": "SELECT * FROM foo",
      "details": "..."
    }
  }
}
```

## 7.6 Security

### 7.6.1 Query Validation

All queries received via MCP MUST be validated for read-only operations (see [Section 6.4.3](./06-query-engine.md#643-read-only-enforcement)).

### 7.6.2 Input Sanitization

Table names and other identifiers MUST be validated against allowed patterns:

```typescript
function validateIdentifier(name: string): void {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid identifier: ${name}`);
  }
}
```

### 7.6.3 Rate Limiting

LoreBI SHOULD implement rate limiting on the MCP endpoint to prevent abuse.
