# Appendix B: Mosaic Specification Schema

## B.1 Overview

This appendix documents the Mosaic specification format used by LoreBI for dashboard definitions.

## B.2 Top-Level Schema

```typescript
interface MosaicSpec {
  meta?: MetaInfo;
  data?: Record<string, string>;
  params?: Record<string, any>;
  vconcat?: LayoutElement[];
  hconcat?: LayoutElement[];
  plot?: PlotMark[];
  input?: InputSpec;
  width?: number;
  height?: number;
}

interface MetaInfo {
  title?: string;
  description?: string;
  created?: string;  // ISO 8601
  modified?: string; // ISO 8601
  author?: string;
  tags?: string[];
}
```

## B.3 Data Definitions

```typescript
// Data sources are named SQL queries
interface DataDefinitions {
  [name: string]: string;  // SQL query
}
```

Example:
```json
{
  "data": {
    "production": "SELECT date, site, tons FROM production_daily",
    "sites": "SELECT DISTINCT site FROM production_daily ORDER BY site"
  }
}
```

## B.4 Layout Elements

### B.4.1 Vertical Concatenation

```typescript
interface VConcat {
  vconcat: LayoutElement[];
}
```

### B.4.2 Horizontal Concatenation

```typescript
interface HConcat {
  hconcat: LayoutElement[];
}
```

### B.4.3 Layout Element Types

```typescript
type LayoutElement = 
  | VConcat 
  | HConcat 
  | PlotSpec 
  | InputSpec;
```

## B.5 Plot Specifications

```typescript
interface PlotSpec {
  plot: PlotMark[];
  width?: number;
  height?: number;
  margin?: MarginSpec;
  style?: StyleSpec;
}

interface MarginSpec {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}
```

## B.6 Mark Types

### B.6.1 Bar Marks

```typescript
interface BarMark {
  mark: "barX" | "barY";
  data: DataRef;
  x: ChannelSpec;
  y: ChannelSpec;
  fill?: ChannelSpec | string;
  stroke?: ChannelSpec | string;
  opacity?: number;
}
```

Example:
```json
{
  "mark": "barY",
  "data": {"from": "production"},
  "x": "site",
  "y": {"sum": "tons"},
  "fill": "steelblue"
}
```

### B.6.2 Line Marks

```typescript
interface LineMark {
  mark: "line" | "lineY";
  data: DataRef;
  x: ChannelSpec;
  y: ChannelSpec;
  stroke?: ChannelSpec | string;
  strokeWidth?: number;
}
```

### B.6.3 Area Marks

```typescript
interface AreaMark {
  mark: "areaY";
  data: DataRef;
  x: ChannelSpec;
  y: ChannelSpec;
  fill?: ChannelSpec | string;
}
```

### B.6.4 Dot Marks

```typescript
interface DotMark {
  mark: "dot";
  data: DataRef;
  x: ChannelSpec;
  y: ChannelSpec;
  r?: ChannelSpec | number;
  fill?: ChannelSpec | string;
}
```

### B.6.5 Rectangle Marks (Histogram)

```typescript
interface RectMark {
  mark: "rectY";
  data: DataRef;
  x: BinSpec;
  y: AggregateSpec;
  fill?: string;
}
```

### B.6.6 Text Marks

```typescript
interface TextMark {
  mark: "text";
  data: DataRef;
  x: ChannelSpec;
  y: ChannelSpec;
  text: ChannelSpec;
  fontSize?: number;
}
```

### B.6.7 Rule Marks

```typescript
interface RuleMark {
  mark: "ruleX" | "ruleY";
  x?: number | string;
  y?: number | string;
  stroke?: string;
  strokeDasharray?: string;
}
```

## B.7 Channel Specifications

### B.7.1 Simple Field

```typescript
type SimpleChannel = string;  // Column name
```

Example: `"site"`

### B.7.2 Aggregated Field

```typescript
interface AggregateSpec {
  sum?: string;
  count?: null;
  avg?: string;
  min?: string;
  max?: string;
  median?: string;
}
```

Examples:
```json
{"sum": "tons"}
{"count": null}
{"avg": "price"}
```

### B.7.3 Binned Field

```typescript
interface BinSpec {
  bin: string;
  maxbins?: number;
  step?: number;
}
```

Example:
```json
{"bin": "date", "maxbins": 30}
```

## B.8 Data References

```typescript
interface DataRef {
  from: string;        // Name from data definitions
  filterBy?: string;   // Selection parameter name
}
```

Example:
```json
{
  "data": {
    "from": "production",
    "filterBy": "$site_filter"
  }
}
```

## B.9 Input Specifications

### B.9.1 Menu (Dropdown)

```typescript
interface MenuInput {
  input: "menu";
  from: string;      // Data source name
  column: string;    // Column to populate options
  label?: string;    // Display label
  as: string;        // Selection parameter name (starts with $)
}
```

Example:
```json
{
  "input": "menu",
  "from": "sites",
  "column": "site",
  "label": "Select Site",
  "as": "$site_filter"
}
```

### B.9.2 Slider

```typescript
interface SliderInput {
  input: "slider";
  min: number;
  max: number;
  step?: number;
  value?: number;
  label?: string;
  as: string;
}
```

### B.9.3 Text Input

```typescript
interface TextInput {
  input: "text";
  placeholder?: string;
  label?: string;
  as: string;
}
```

## B.10 Selection Specifications

### B.10.1 Interval Selection

```typescript
interface IntervalSelect {
  select: "intervalX" | "intervalY" | "intervalXY";
  as: string;  // Selection parameter name
}
```

Example:
```json
{
  "plot": [
    {
      "mark": "rectY",
      "data": {"from": "production"},
      "x": {"bin": "date"},
      "y": {"count": null}
    },
    {
      "select": "intervalX",
      "as": "$date_range"
    }
  ]
}
```

### B.10.2 Point Selection

```typescript
interface PointSelect {
  select: "point";
  as: string;
}
```

## B.11 Complete Example

```json
{
  "meta": {
    "title": "Production Dashboard",
    "description": "Daily production by site with interactive filtering"
  },
  "data": {
    "production": "SELECT date, site, product, tons FROM production_daily",
    "sites": "SELECT DISTINCT site FROM production_daily ORDER BY site",
    "products": "SELECT DISTINCT product FROM production_daily ORDER BY product"
  },
  "vconcat": [
    {
      "hconcat": [
        {
          "input": "menu",
          "from": "sites",
          "column": "site",
          "label": "Site",
          "as": "$site"
        },
        {
          "input": "menu",
          "from": "products",
          "column": "product",
          "label": "Product",
          "as": "$product"
        }
      ]
    },
    {
      "hconcat": [
        {
          "plot": [
            {
              "mark": "barY",
              "data": {"from": "production", "filterBy": "$brush"},
              "x": "site",
              "y": {"sum": "tons"},
              "fill": "site"
            }
          ],
          "width": 300,
          "height": 250
        },
        {
          "plot": [
            {
              "mark": "barY",
              "data": {"from": "production", "filterBy": "$brush"},
              "x": "product",
              "y": {"sum": "tons"},
              "fill": "product"
            }
          ],
          "width": 300,
          "height": 250
        }
      ]
    },
    {
      "plot": [
        {
          "mark": "rectY",
          "data": {"from": "production"},
          "x": {"bin": "date"},
          "y": {"count": null},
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

## B.12 JSON Schema

A formal JSON Schema for validation is available at:

```
/api/schema/mosaic
```

Or in the repository at:

```
/schemas/mosaic-spec.json
```
