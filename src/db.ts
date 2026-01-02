import { DuckDBInstance } from "@duckdb/node-api";

let instance: DuckDBInstance | null = null;
let connection: any = null;

export interface QueryResult {
  columns: string[];
  types: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
}

export interface TableInfo {
  name: string;
  type: string;
  schema: string;
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
}

const WRITE_KEYWORDS = [
  "INSERT",
  "UPDATE",
  "DELETE",
  "DROP",
  "CREATE",
  "ALTER",
  "TRUNCATE",
];

export function validateReadOnly(sql: string): void {
  const upperSql = sql.toUpperCase().trim();
  for (const keyword of WRITE_KEYWORDS) {
    if (upperSql.startsWith(keyword)) {
      throw new Error(`Write operations not allowed: ${keyword}`);
    }
  }
}

export async function initDb(): Promise<void> {
  const dbPath = process.env.DATABASE_PATH || ":memory:";
  instance = await DuckDBInstance.create(dbPath);
  connection = await instance.connect();

  // Initialize lorebi schema
  await connection.run("CREATE SCHEMA IF NOT EXISTS lorebi");

  // Create system tables
  await connection.run(`
    CREATE TABLE IF NOT EXISTS lorebi.sources (
      name VARCHAR PRIMARY KEY,
      lore TEXT,
      sql TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT now(),
      last_run TIMESTAMP,
      last_error TEXT
    )
  `);

  await connection.run(`
    CREATE TABLE IF NOT EXISTS lorebi.dashboards (
      name VARCHAR PRIMARY KEY,
      title VARCHAR NOT NULL,
      description TEXT,
      spec JSON NOT NULL,
      tags VARCHAR[],
      created_at TIMESTAMP DEFAULT now(),
      created_by VARCHAR,
      modified_at TIMESTAMP,
      modified_by VARCHAR
    )
  `);

  await connection.run(`
    CREATE TABLE IF NOT EXISTS lorebi.logs (
      id INTEGER PRIMARY KEY,
      timestamp TIMESTAMP DEFAULT now(),
      event_type VARCHAR,
      details JSON
    )
  `);

  console.log("✓ DuckDB initialized");
}

export async function query(sql: string): Promise<QueryResult> {
  if (!connection) {
    throw new Error("Database not initialized");
  }

  const start = performance.now();
  const reader = await connection.runAndReadAll(sql);
  const end = performance.now();

  const columns = reader.columnNames();
  const types = reader.columnTypes().map((t: any) => t.toString());
  const rawRows = reader.getRows();

  // Serialize values to handle BigInt and Date types
  const rows = rawRows.map((row: any[]) =>
    row.map((val) => {
      if (val === null || val === undefined) return val;
      if (typeof val === "bigint") return Number(val);
      if (val instanceof Date) return val.toISOString();
      if (typeof val?.toISOString === "function") return val.toISOString();
      return val;
    })
  );

  return {
    columns,
    types,
    rows,
    rowCount: rows.length,
    executionTime: Math.round(end - start),
  };
}

export async function execute(sql: string): Promise<void> {
  if (!connection) {
    throw new Error("Database not initialized");
  }
  await connection.run(sql);
}

export async function listTables(): Promise<TableInfo[]> {
  const result = await query(`
    SELECT table_schema as schema, table_name as name, table_type as type
    FROM information_schema.tables
    WHERE table_schema NOT IN ('lorebi', 'information_schema', 'pg_catalog')
    ORDER BY table_schema, table_name
  `);

  return result.rows.map((row) => ({
    schema: row[0],
    name: row[1],
    type: row[2],
  }));
}

export async function describeTable(tableName: string): Promise<ColumnInfo[]> {
  // Validate table name to prevent injection
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)?$/.test(tableName)) {
    throw new Error(`Invalid table name: ${tableName}`);
  }

  const result = await query(`DESCRIBE ${tableName}`);

  return result.rows.map((row) => ({
    name: row[0],
    type: row[1],
    nullable: row[2] === "YES",
  }));
}

export async function sampleTable(
  tableName: string,
  limit: number = 10
): Promise<QueryResult> {
  // Validate table name
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)?$/.test(tableName)) {
    throw new Error(`Invalid table name: ${tableName}`);
  }

  const safeLimit = Math.min(Math.max(1, limit), 100);
  return query(`SELECT * FROM ${tableName} LIMIT ${safeLimit}`);
}

export function getConnection() {
  return connection;
}

export function getInstance() {
  return instance;
}
