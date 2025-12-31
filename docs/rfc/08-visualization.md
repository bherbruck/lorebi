# Section 8: Visualization

## 8.1 Overview

LoreBI uses Mosaic for visualization. Mosaic is a system for linking data visualizations, selections, and interactions through a declarative specification format.

## 8.2 Mosaic Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Mosaic Specification (JSON)                │
│                                                                 │
│  ┌─────────────┐  ┌─────────────────────┐  ┌─────────────────┐ │
│  │    meta     │  │        data         │  │     layout      │ │
│  │  - title    │  │  - named queries    │  │  - vconcat      │ │
│  │  - desc     │  │  - SQL definitions  │  │  - hconcat      │ │
│  └─────────────┘  └─────────────────────┘  │  - plots        │ │
│                                            │  - inputs       │ │
│                                            └─────────────────┘ │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                       Mosaic Runtime                            │
│                                                                 │
│  ┌─────────────┐  ┌─────────────────────┐  ┌─────────────────┐ │
│  │ Coordinator │  │    DuckDB-WASM      │  │    vgplot       │ │
│  │  - queries  │  │    (or server)      │  │  - rendering    │ │
│  │  - filters  │◄─┼─►  - execution      │◄─┼─► - interaction │ │
│  │  - state    │  │                     │  │                 │ │
│  └─────────────┘  └─────────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 8.3 Specification Format

### 8.3.1 Top-Level Structure

```json
{
  "meta": {
    "title": "Dashboard Title",
    "description": "Dashboard description",
    "created": "2025-12-30T10:00:00Z",
    "modified": "2025-12-30T10:00:00Z"
  },
  "data": {
    "<name>": "<sql-query>",
    ...
  },
  "params": {
    "<name>": "<default-value>",
    ...
  },
  "vconcat": [ ... ]  // or "hconcat", or single plot
}
```

### 8.3.2 Data Definitions

The `data` object defines named queries that plots can reference:

```json
{
  "data": {
    "production": "SELECT date, site, tons FROM production_daily",
    "sites": "SELECT DISTINCT site FROM production_daily ORDER BY site"
  }
}
```

### 8.3.3 Layout

Layouts compose plots and inputs vertically (`vconcat`) or horizontally (`hconcat`):

```json
{
  "vconcat": [
    { "hconcat": [ <plot1>, <plot2> ] },
    { "input": "menu", ... },
    <plot3>
  ]
}
```

### 8.3.4 Plots

```json
{
  "plot": [
    {
      "mark": "barY",
      "data": { "from": "production" },
      "x": "site",
      "y": { "sum": "tons" },
      "fill": "site"
    }
  ],
  "width": 400,
  "height": 300
}
```

### 8.3.5 Inputs

Inputs provide interactive filtering:

```json
{
  "input": "menu",
  "from": "sites",
  "column": "site",
  "label": "Select Site",
  "as": "$site_filter"
}
```

### 8.3.6 Crossfilter

Selections enable linked filtering across plots:

```json
{
  "plot": [
    {
      "mark": "rectY",
      "data": { "from": "production" },
      "x": { "bin": "date" },
      "y": { "count": null },
      "fill": "steelblue"
    },
    {
      "select": "intervalX",
      "as": "$date_range"
    }
  ]
}
```

## 8.4 Supported Mark Types

| Mark | Description | Typical Use |
|------|-------------|-------------|
| `barX` | Horizontal bars | Categorical comparison |
| `barY` | Vertical bars | Categorical comparison |
| `line` | Line chart | Time series |
| `lineY` | Line chart (y-axis focused) | Trends |
| `areaY` | Filled area | Cumulative values |
| `dot` | Scatter plot | Correlation |
| `rectY` | Rectangles (histogram) | Distribution |
| `text` | Text labels | Annotations |
| `ruleX` / `ruleY` | Reference lines | Thresholds |

## 8.5 Aggregations

| Aggregation | Description |
|-------------|-------------|
| `{ "sum": "<column>" }` | Sum of values |
| `{ "count": null }` | Count of rows |
| `{ "avg": "<column>" }` | Average |
| `{ "min": "<column>" }` | Minimum |
| `{ "max": "<column>" }` | Maximum |
| `{ "median": "<column>" }` | Median |

## 8.6 Frontend Integration

### 8.6.1 React Component

```tsx
// frontend/src/MosaicViewer.tsx

import { useEffect, useRef } from 'react';
import { Coordinator, wasmConnector } from '@uwdata/mosaic-core';
import { parseSpec, astToDOM } from '@uwdata/mosaic-spec';

interface MosaicViewerProps {
  spec: object;
  serverUrl?: string;
}

export function MosaicViewer({ spec, serverUrl }: MosaicViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!containerRef.current) return;
    
    // Initialize coordinator with DuckDB connection
    const coordinator = new Coordinator();
    
    if (serverUrl) {
      // Use server-side DuckDB
      coordinator.databaseConnector(socketConnector(serverUrl));
    } else {
      // Use client-side DuckDB-WASM
      coordinator.databaseConnector(wasmConnector());
    }
    
    // Parse and render spec
    const ast = parseSpec(spec);
    const dom = astToDOM(ast);
    
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(dom);
    
    return () => {
      coordinator.clear();
    };
  }, [spec, serverUrl]);
  
  return <div ref={containerRef} className="mosaic-container" />;
}
```

### 8.6.2 Server-Side Execution

For large datasets, queries SHOULD execute on the server rather than in DuckDB-WASM. LoreBI provides a WebSocket connector:

```typescript
// Server endpoint
app.ws('/mosaic', {
  message(ws, message) {
    const { id, sql } = JSON.parse(message);
    try {
      const result = db.query(sql);
      ws.send(JSON.stringify({ id, result }));
    } catch (error) {
      ws.send(JSON.stringify({ id, error: error.message }));
    }
  }
});
```

## 8.7 Example Specifications

### 8.7.1 Simple Bar Chart

```json
{
  "meta": { "title": "Production by Site" },
  "data": {
    "production": "SELECT site, SUM(tons) as tons FROM production_daily GROUP BY site"
  },
  "plot": [
    {
      "mark": "barY",
      "data": { "from": "production" },
      "x": "site",
      "y": "tons",
      "fill": "steelblue"
    }
  ],
  "width": 500,
  "height": 300
}
```

### 8.7.2 Time Series with Filter

```json
{
  "meta": { "title": "Production Trend" },
  "data": {
    "daily": "SELECT date, site, tons FROM production_daily",
    "sites": "SELECT DISTINCT site FROM production_daily"
  },
  "vconcat": [
    {
      "input": "menu",
      "from": "sites",
      "column": "site",
      "label": "Site",
      "as": "$site"
    },
    {
      "plot": [
        {
          "mark": "lineY",
          "data": { 
            "from": "daily",
            "filterBy": "$site"
          },
          "x": "date",
          "y": "tons",
          "stroke": "site"
        }
      ],
      "width": 600,
      "height": 300
    }
  ]
}
```

### 8.7.3 Dashboard with Crossfilter

```json
{
  "meta": { "title": "Sales Dashboard" },
  "data": {
    "sales": "SELECT * FROM sales_history"
  },
  "vconcat": [
    {
      "hconcat": [
        {
          "plot": [
            {
              "mark": "barY",
              "data": { "from": "sales", "filterBy": "$brush" },
              "x": "region",
              "y": { "sum": "revenue" },
              "fill": "region"
            }
          ],
          "width": 300
        },
        {
          "plot": [
            {
              "mark": "barY",
              "data": { "from": "sales", "filterBy": "$brush" },
              "x": "channel",
              "y": { "sum": "revenue" },
              "fill": "channel"
            }
          ],
          "width": 300
        }
      ]
    },
    {
      "plot": [
        {
          "mark": "rectY",
          "data": { "from": "sales" },
          "x": { "bin": "sale_date" },
          "y": { "count": null },
          "fill": "steelblue"
        },
        {
          "select": "intervalX",
          "as": "$brush"
        }
      ],
      "width": 620,
      "height": 100
    }
  ]
}
```

## 8.8 Validation

### 8.8.1 Schema Validation

LoreBI SHOULD validate Mosaic specifications before saving:

```typescript
import Ajv from 'ajv';
import mosaicSchema from './mosaic-schema.json';

const ajv = new Ajv();
const validate = ajv.compile(mosaicSchema);

export function validateSpec(spec: object): void {
  if (!validate(spec)) {
    throw new Error(`Invalid Mosaic spec: ${JSON.stringify(validate.errors)}`);
  }
}
```

### 8.8.2 Query Validation

Data queries in specs SHOULD be validated before execution:

```typescript
export function validateSpecQueries(spec: object): void {
  const data = spec.data || {};
  for (const [name, sql] of Object.entries(data)) {
    db.validateReadOnly(sql);
  }
}
```
