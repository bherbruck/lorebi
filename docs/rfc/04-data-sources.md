# Section 4: Data Sources

## 4.1 Overview

LoreBI supports three distinct data source types:

| Type | Mechanism | Storage | Freshness | Best For |
|------|-----------|---------|-----------|----------|
| **Live** | `ATTACH` to external DB | Source DB | Real-time | Current state, live dashboards |
| **Extract (Table)** | `CREATE TABLE AS SELECT` | DuckDB internal | Scheduled | Fast queries, working data |
| **Extract (File)** | `COPY TO` Parquet/CSV | File system | Scheduled | Portable data, versioning, archival |

All three types:
- Are created and managed by LoreBI
- Are exposed as views for uniform SQL access
- Support scheduled refresh from source databases

The key difference between Extract (Table) and Extract (File):
- **Table**: Data lives inside DuckDB's storage engine. Fastest queries, but not portable.
- **File**: Data exported to Parquet/CSV files. Slightly slower queries, but files can be versioned, shared, or used by other tools.

## 4.2 Configuration Model

LoreBI supports two configuration tiers, modeled after Grafana's provisioning system:

### 4.2.1 Two-Tier Configuration

| Tier | Storage | Editable | Managed By |
|------|---------|----------|------------|
| **Provisioned** | YAML files | No (read-only) | DevOps, version control |
| **User-created** | DuckDB tables | Yes | UI, Claude |

Provisioned sources are loaded on startup and cannot be modified at runtime. User-created sources are stored in DuckDB and can be created, modified, or deleted through the UI or Claude.

### 4.2.2 Provisioned Sources (YAML)

Provisioned sources live in `/config/datasources.yaml` and are loaded on startup:

```yaml
# /config/datasources.yaml
# These sources are READ-ONLY at runtime

sources:
  - name: erp
    type: live
    connection: "postgres:host=${ERP_HOST} dbname=prod user=readonly password=${ERP_PASSWORD}"
    read_only: true
    provisioned: true  # Implicit, but can be explicit

  - name: production_archive
    type: extract_file
    connection: "postgres:host=${SCADA_HOST} dbname=production password=${SCADA_PASSWORD}"
    schedule: "0 3 * * *"
    format: parquet
    path: "/data/extracts/production/"
    query: |
      SELECT site, date, product, tons FROM daily_production
```

Provisioned sources:
- MUST be loaded before user-created sources
- MUST NOT be editable via UI or Claude
- SHOULD display a "provisioned" indicator in UI
- MAY be refreshed/reconnected but not reconfigured

### 4.2.3 User-Created Sources (DuckDB)

User-created sources are stored in the `lorebi.sources` table:

```sql
CREATE TABLE lorebi.sources (
  name VARCHAR PRIMARY KEY,
  type VARCHAR NOT NULL,           -- 'live', 'extract_table', 'extract_file', 'external_file'
  connection VARCHAR,              -- Connection string (encrypted at rest)
  query TEXT,                      -- Source query for extracts
  schedule VARCHAR,                -- Cron expression
  format VARCHAR,                  -- 'parquet', 'csv' for file extracts
  path VARCHAR,                    -- Output path for file extracts
  options JSON,                    -- Additional options
  created_at TIMESTAMP DEFAULT now(),
  created_by VARCHAR,              -- 'ui', 'claude', or user identifier
  last_refresh TIMESTAMP,
  last_error TEXT
);
```

User-created sources:
- MAY be created via UI or Claude conversation
- MAY be modified or deleted at runtime
- MUST be validated before saving
- SHOULD track creation/modification metadata

### 4.2.4 Source Creation via Claude

**Example conversation:**

> **User:** "Connect to our sales database on sales-db.internal"
>
> **Claude:** "I'll help you set up that connection. What type of database is it - Postgres, MySQL, or SQL Server?"
>
> **User:** "Postgres, read-only user is 'reports' with password 'xxx'"
>
> **Claude:** "Got it. Let me create that connection and test it..."
> 
> ```sql
> INSERT INTO lorebi.sources (name, type, connection, created_by)
> VALUES ('sales_db', 'live', 'postgres:host=sales-db.internal user=reports password=***', 'claude');
> 
> ATTACH 'postgres:host=sales-db.internal...' AS sales_db READ_ONLY;
> SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' LIMIT 5;
> ```
>
> "Connected! I can see tables: `orders`, `customers`, `products`, `shipments`, `returns`. What would you like to explore?"

### 4.2.5 Merged View

At runtime, LoreBI presents a unified view of all sources:

```sql
-- System view combining both tiers
CREATE VIEW lorebi.all_sources AS
SELECT name, type, connection, schedule, true as provisioned, null as created_at
FROM lorebi.provisioned_sources  -- Loaded from YAML into memory
UNION ALL
SELECT name, type, connection, schedule, false as provisioned, created_at
FROM lorebi.sources;             -- User-created
```

### 4.2.6 Precedence

If a provisioned source and user-created source have the same name:
- The provisioned source MUST take precedence
- LoreBI SHOULD log a warning
- The user-created source SHOULD be ignored (not deleted)

## 4.3 Live Connections

### 4.3.1 Description

Live connections proxy queries directly to external databases using DuckDB's `ATTACH` command. Queries execute against the source database in real-time.

### 4.3.2 Supported Databases

| Database | Connection String Format |
|----------|-------------------------|
| PostgreSQL | `postgres:host=<host> dbname=<db> user=<user> password=<pass>` |
| MySQL | `mysql:host=<host> database=<db> user=<user> password=<pass>` |
| SQL Server | `sqlserver:server=<host>;database=<db>;user=<user>;password=<pass>` |

### 4.3.3 Configuration

```yaml
- name: <source-name>
  type: live
  connection: "<connection-string>"
  read_only: true  # RECOMMENDED: prevent accidental writes
  views:
    - name: <view-name>
      query: <sql-query>
```

### 4.3.4 Initialization

On server startup, LoreBI MUST:

1. Parse the connection string
2. Execute `ATTACH '<connection>' AS <name> [READ_ONLY]`
3. Create views for each configured view definition

Example generated SQL:

```sql
ATTACH 'postgres:host=erp.local dbname=prod user=readonly' AS erp READ_ONLY;
CREATE VIEW current_inventory AS SELECT * FROM erp.inventory WHERE archived = false;
```

### 4.3.5 Considerations

- **Latency**: Queries incur network round-trip time
- **Load**: Heavy queries impact source database
- **Availability**: Source database must be reachable
- **Security**: Credentials in connection string; use environment variables

## 4.4 Extract Tables

### 4.4.1 Description

Extract tables copy data from external sources into DuckDB's native storage on a schedule. Queries execute against the local copy, providing fast performance at the cost of staleness.

### 4.4.2 Configuration

```yaml
- name: <table-name>
  type: extract_table
  connection: "<connection-string>"
  schedule: "<cron-expression>"
  query: |
    <sql-query>
  incremental:              # OPTIONAL: incremental refresh
    key: <column-name>      # Column to track (e.g., updated_at)
    mode: append | merge    # Append new rows or merge updates
```

### 4.4.3 Refresh Mechanism

LoreBI MUST support scheduled refresh via cron expressions:

| Expression | Meaning |
|------------|---------|
| `0 * * * *` | Every hour |
| `0 2 * * *` | Daily at 2am |
| `0 2 * * 0` | Weekly on Sunday at 2am |
| `0 2 1 * *` | Monthly on 1st at 2am |

### 4.4.4 Full Refresh

For full refresh (default):

```sql
CREATE OR REPLACE TABLE <name> AS <query>;
```

### 4.4.5 Incremental Refresh

For incremental refresh with `mode: append`:

```sql
INSERT INTO <name> 
SELECT * FROM (<query>) 
WHERE <key> > (SELECT MAX(<key>) FROM <name>);
```

For incremental refresh with `mode: merge`:

```sql
-- Requires primary key definition
DELETE FROM <name> WHERE <pk> IN (SELECT <pk> FROM (<query>) WHERE <key> > <last_sync>);
INSERT INTO <name> SELECT * FROM (<query>) WHERE <key> > <last_sync>;
```

### 4.4.6 Considerations

- **Storage**: Extracted data consumes local storage
- **Staleness**: Data age depends on refresh schedule
- **Initial Load**: First extraction may take significant time

## 4.5 Extract (File) Sources

### 4.5.1 Description

File extracts export data from external sources to Parquet or CSV files on a schedule. LoreBI creates and manages these files. Queries use DuckDB's file reading functions.

**Advantages over Table extracts:**
- **Portable**: Files can be copied, shared, or used by other tools (Pandas, Spark, etc.)
- **Versionable**: Keep historical snapshots by date
- **Archival**: Move old files to cold storage
- **Inspectable**: Files can be examined outside LoreBI

### 4.5.2 Supported Formats

| Format | Write Method | Read Method | Use Case |
|--------|--------------|-------------|----------|
| Parquet | `COPY TO ... (FORMAT PARQUET)` | `read_parquet()` | Default, best compression/speed |
| CSV | `COPY TO ... (FORMAT CSV)` | `read_csv()` | Interoperability with legacy tools |

**Parquet is RECOMMENDED** for all file extracts due to columnar compression and query performance.

### 4.5.3 Configuration

```yaml
- name: sales_archive
  type: extract_file
  connection: "postgres:host=erp.local dbname=prod user=readonly password=${ERP_PASSWORD}"
  schedule: "0 3 * * *"  # Daily at 3am
  format: parquet        # or csv
  path: "/data/extracts/sales/"
  filename: "sales_{date}.parquet"  # {date} replaced with YYYY-MM-DD
  query: |
    SELECT 
      id, customer_id, product_id, quantity, unit_price,
      sale_date, region, channel
    FROM sales
    WHERE sale_date >= CURRENT_DATE - INTERVAL '90 days'
  retention:
    keep_days: 30        # Delete files older than 30 days
    keep_versions: 7     # Or keep at least 7 versions
```

### 4.5.4 File Naming

LoreBI supports templated filenames:

| Template | Expansion | Example |
|----------|-----------|---------|
| `{date}` | YYYY-MM-DD | `sales_2025-12-31.parquet` |
| `{datetime}` | YYYY-MM-DD_HH-MM | `sales_2025-12-31_03-00.parquet` |
| `{timestamp}` | Unix timestamp | `sales_1735624800.parquet` |

### 4.5.5 Refresh Mechanism

On scheduled refresh:

```sql
-- Export to new file
COPY (
  SELECT ... FROM source_query
) TO '/data/extracts/sales/sales_2025-12-31.parquet' (FORMAT PARQUET);

-- Update view to point to latest files
CREATE OR REPLACE VIEW sales_archive AS 
  SELECT * FROM read_parquet('/data/extracts/sales/sales_*.parquet');
```

### 4.5.6 Partitioned Exports

For large datasets, LoreBI MAY support partitioned exports:

```yaml
- name: events
  type: extract_file
  format: parquet
  path: "/data/extracts/events/"
  partition_by: ["year", "month"]
  query: |
    SELECT *, 
      YEAR(event_date) as year,
      MONTH(event_date) as month
    FROM events
```

Results in:
```
/data/extracts/events/
├── year=2025/
│   ├── month=01/
│   │   └── data.parquet
│   └── month=02/
│       └── data.parquet
```

### 4.5.7 Retention Policy

LoreBI SHOULD clean up old extract files based on configuration:

```typescript
async function cleanupOldExtracts(config: ExtractConfig) {
  const files = await glob(`${config.path}/*.parquet`);
  const cutoff = Date.now() - config.retention.keep_days * 86400000;
  
  const toDelete = files
    .filter(f => f.mtime < cutoff)
    .slice(0, -config.retention.keep_versions); // Keep minimum versions
    
  for (const file of toDelete) {
    await unlink(file);
  }
}
```

### 4.5.8 Considerations

- **Storage**: Parquet files are compressed but still consume disk space
- **Query speed**: Slightly slower than DuckDB tables, but often negligible
- **Portability**: Files can be used by any tool that reads Parquet/CSV

## 4.6 External File Sources

### 4.6.1 Description

In addition to file extracts that LoreBI creates, LoreBI MAY query files created by external ETL processes. These are read-only references to existing files.

### 4.6.2 Configuration

```yaml
- name: legacy_data
  type: external_file
  path: "/data/imports/legacy/*.parquet"
  format: parquet
  # No schedule, connection, or query - just reading existing files
```

### 4.6.3 Use Cases

- Legacy data exported from other systems
- Data shared by other teams
- Files from external ETL pipelines (Airflow, dbt, etc.)

### 4.6.4 Generated Views

```sql
CREATE VIEW legacy_data AS 
  SELECT * FROM read_parquet('/data/imports/legacy/*.parquet');
```

## 4.7 View Definitions

### 4.6.1 Purpose

Views provide a stable interface to underlying data sources. Even if the underlying source changes (e.g., from file to database), queries against views remain unchanged.

### 4.6.2 Explicit Views

Views may be defined explicitly in `/config/views.sql`:

```sql
-- /config/views.sql

-- Computed view joining multiple sources
CREATE VIEW dealer_performance AS
SELECT 
  d.id,
  d.name,
  d.region,
  d.type,
  SUM(s.quantity * s.unit_price) as revenue,
  COUNT(DISTINCT s.id) as order_count
FROM dealers d
LEFT JOIN sales_history s ON s.dealer_id = d.id
GROUP BY d.id, d.name, d.region, d.type;

-- Filtered view for specific use case
CREATE VIEW active_dealers AS
SELECT * FROM dealers WHERE status = 'active';
```

### 4.6.3 Load Order

On startup, LoreBI MUST:

1. Initialize DuckDB
2. Process `datasources.yaml` (attach databases, create source views)
3. Execute `views.sql` (create computed/filtered views)

## 4.8 Environment Variables

Connection strings MAY reference environment variables using `${VAR_NAME}` syntax:

```yaml
connection: "postgres:host=${DB_HOST} password=${DB_PASSWORD}"
```

LoreBI MUST substitute environment variables before parsing connection strings.

## 4.9 Error Handling

### 4.8.1 Connection Failures

If a live connection fails to attach:

- LoreBI SHOULD log the error with details
- LoreBI SHOULD continue starting (partial availability)
- Queries against that source MUST return an error indicating unavailability

### 4.8.2 Refresh Failures

If an extract refresh fails:

- LoreBI MUST retain the previous data
- LoreBI MUST log the error with details
- LoreBI SHOULD retry according to a backoff policy

### 4.8.3 File Not Found

If a file source path matches no files:

- LoreBI SHOULD log a warning
- Queries against that source MUST return an empty result or error based on configuration
