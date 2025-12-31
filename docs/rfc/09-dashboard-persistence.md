# Section 9: Dashboard Persistence

## 9.1 Overview

LoreBI stores dashboards in the `lorebi.dashboards` table, enabling Claude and the UI to create, modify, and query dashboards through SQL.

## 9.2 Storage Schema

```sql
CREATE TABLE lorebi.dashboards (
  name VARCHAR PRIMARY KEY,
  title VARCHAR NOT NULL,
  description TEXT,
  spec JSON NOT NULL,              -- Mosaic specification
  tags VARCHAR[],                  -- Categorization tags
  created_at TIMESTAMP DEFAULT now(),
  created_by VARCHAR,              -- 'claude', 'ui', or user identifier
  modified_at TIMESTAMP,
  modified_by VARCHAR
);

-- Index for listing/searching
CREATE INDEX idx_dashboards_modified ON lorebi.dashboards(modified_at DESC);
```

## 9.3 Dashboard Operations

### 9.3.1 Create Dashboard

```sql
INSERT INTO lorebi.dashboards (name, title, description, spec, tags, created_by)
VALUES (
  'production-by-site',
  'Production by Site',
  'Daily production volumes broken down by site',
  '{
    "data": {"production": "SELECT date, site, tons FROM production_daily"},
    "plot": [{"mark": "barY", "data": {"from": "production"}, "x": "site", "y": {"sum": "tons"}}]
  }'::JSON,
  ARRAY['production', 'operations'],
  'claude'
);
```

### 9.3.2 List Dashboards

```sql
SELECT name, title, description, tags, modified_at, created_by
FROM lorebi.dashboards
ORDER BY modified_at DESC;
```

### 9.3.3 Load Dashboard

```sql
SELECT * FROM lorebi.dashboards WHERE name = 'production-by-site';
```

### 9.3.4 Update Dashboard

```sql
UPDATE lorebi.dashboards
SET 
  title = 'Updated Title',
  spec = '...'::JSON,
  modified_at = now(),
  modified_by = 'claude'
WHERE name = 'production-by-site';
```

### 9.3.5 Delete Dashboard

```sql
DELETE FROM lorebi.dashboards WHERE name = 'production-by-site';
```

## 9.4 Claude Integration

Claude manages dashboards directly through SQL:

**User:** "Save this as 'Q4 Sales Report'"

**Claude:**
```sql
INSERT INTO lorebi.dashboards (name, title, spec, created_by)
VALUES ('q4-sales-report', 'Q4 Sales Report', '{"data":...}'::JSON, 'claude');
```

**User:** "Show me my saved dashboards"

**Claude:**
```sql
SELECT name, title, description, created_at, modified_at
FROM lorebi.dashboards 
ORDER BY modified_at DESC 
LIMIT 20;
```

**User:** "Delete the old test dashboard"

**Claude:**
```sql
DELETE FROM lorebi.dashboards WHERE name = 'test-dashboard';
```

## 9.5 API Endpoints

The REST API wraps these SQL operations:

| Method | Endpoint | SQL |
|--------|----------|-----|
| GET | `/api/dashboards` | `SELECT ... FROM lorebi.dashboards` |
| GET | `/api/dashboards/:name` | `SELECT * FROM lorebi.dashboards WHERE name = $1` |
| POST | `/api/dashboards` | `INSERT INTO lorebi.dashboards ...` |
| PUT | `/api/dashboards/:name` | `UPDATE lorebi.dashboards ... WHERE name = $1` |
| DELETE | `/api/dashboards/:name` | `DELETE FROM lorebi.dashboards WHERE name = $1` |

## 9.6 Naming Conventions

Dashboard names MUST:
- Contain only lowercase letters, numbers, and hyphens
- Start with a letter
- Be 3-64 characters long

```sql
ALTER TABLE lorebi.dashboards 
ADD CONSTRAINT valid_name CHECK (name ~ '^[a-z][a-z0-9-]{2,63}$');
```

## 9.7 Export/Import

### 9.7.1 Export All Dashboards

```sql
COPY lorebi.dashboards TO '/backup/dashboards.parquet' (FORMAT PARQUET);
```

### 9.7.2 Import Dashboards

```sql
INSERT INTO lorebi.dashboards 
SELECT * FROM read_parquet('/backup/dashboards.parquet')
ON CONFLICT (name) DO UPDATE SET 
  spec = EXCLUDED.spec,
  modified_at = now();
```

## 9.8 Backup

Since dashboards live in DuckDB, backup is simply copying the database file:

```bash
cp /data/lorebi.db /backup/lorebi-$(date +%Y%m%d).db
```

Or export just dashboards:

```bash
duckdb /data/lorebi.db -c "COPY lorebi.dashboards TO '/backup/dashboards.parquet'"
```
