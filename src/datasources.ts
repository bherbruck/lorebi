import { readdir, readFile, writeFile, mkdir, rm, exists } from "fs/promises";
import { join } from "path";
import { query, execute } from "./db";

const DATASOURCES_DIR = process.env.DATASOURCES_DIR || "./datasources";

export interface SqlStep {
  filename: string;
  name: string;
  sql: string;
  order: number;
}

export interface DocFile {
  filename: string;
  content: string;
}

export interface StepResult {
  filename: string;
  success: boolean;
  error?: string;
  logs: string[];
  duration: number;
}

export interface Datasource {
  name: string;
  docs: DocFile[];
  steps: SqlStep[];
  dataFiles: string[];
  lastRun: string | null;
  lastError: string | null;
}

export interface DatasourceMetadata {
  name: string;
  lastRun: string | null;
  lastError: string | null;
  stepResults: Record<string, { lastRun: string; success: boolean; error?: string }>;
}

export interface RunOutput {
  success: boolean;
  error?: string;
  stepResults: StepResult[];
  totalDuration: number;
}

// Initialize metadata table
export async function initMetadataTable(): Promise<void> {
  await execute(`
    CREATE TABLE IF NOT EXISTS lorebi.datasource_metadata (
      name VARCHAR PRIMARY KEY,
      last_run TIMESTAMP,
      last_error TEXT,
      step_results JSON
    )
  `);
}

// List all datasources
export async function list(): Promise<Datasource[]> {
  const datasources: Datasource[] = [];

  try {
    const entries = await readdir(DATASOURCES_DIR, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const ds = await load(entry.name);
        if (ds) datasources.push(ds);
      }
    }
  } catch (e) {
    // Directory doesn't exist yet
  }

  return datasources.sort((a, b) => a.name.localeCompare(b.name));
}

// Load a single datasource
export async function load(name: string): Promise<Datasource | null> {
  const dsPath = join(DATASOURCES_DIR, name);

  try {
    const stat = await exists(dsPath);
    if (!stat) return null;
  } catch {
    return null;
  }

  // Read docs from docs/ directory
  const docs: DocFile[] = [];
  const docsPath = join(dsPath, "docs");
  try {
    const docFiles = await readdir(docsPath);
    const mdFiles = docFiles
      .filter((f) => f.endsWith(".md"))
      .sort();

    for (const filename of mdFiles) {
      const content = await readFile(join(docsPath, filename), "utf-8");
      docs.push({ filename, content });
    }
  } catch {
    // No docs directory
  }

  // Read SQL steps from sql/ directory
  const steps: SqlStep[] = [];
  const sqlPath = join(dsPath, "sql");
  try {
    const sqlFiles = await readdir(sqlPath);
    const sqlFilesFiltered = sqlFiles
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (let i = 0; i < sqlFilesFiltered.length; i++) {
      const filename = sqlFilesFiltered[i];
      const sql = await readFile(join(sqlPath, filename), "utf-8");
      // Extract name from filename (remove .sql and leading numbers)
      const stepName = filename.replace(/\.sql$/, "").replace(/^\d+-/, "");
      steps.push({ filename, name: stepName, sql, order: i });
    }
  } catch {
    // No sql directory
  }

  // List data files
  const dataFiles: string[] = [];
  const dataPath = join(dsPath, "data");
  try {
    const files = await readdir(dataPath);
    dataFiles.push(...files);
  } catch {
    // No data directory
  }

  // Get metadata from DB
  const metadata = await getMetadata(name);

  return {
    name,
    docs,
    steps,
    dataFiles,
    lastRun: metadata?.lastRun || null,
    lastError: metadata?.lastError || null,
  };
}

// Get metadata from DB
async function getMetadata(name: string): Promise<DatasourceMetadata | null> {
  try {
    const result = await query(`
      SELECT name, last_run, last_error, step_results
      FROM lorebi.datasource_metadata
      WHERE name = '${escapeString(name)}'
    `);

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      name: row[0],
      lastRun: row[1] ? new Date(row[1]).toISOString() : null,
      lastError: row[2],
      stepResults: row[3] ? JSON.parse(row[3]) : {},
    };
  } catch {
    return null;
  }
}

// Update metadata in DB
async function updateMetadata(
  name: string,
  lastRun: Date,
  lastError: string | null,
  stepResults: Record<string, { lastRun: string; success: boolean; error?: string }>
): Promise<void> {
  const safeName = escapeString(name);
  const safeError = lastError ? `'${escapeString(lastError)}'` : "NULL";
  const safeStepResults = `'${escapeString(JSON.stringify(stepResults))}'`;

  await execute(`
    INSERT INTO lorebi.datasource_metadata (name, last_run, last_error, step_results)
    VALUES ('${safeName}', now(), ${safeError}, ${safeStepResults})
    ON CONFLICT (name) DO UPDATE SET
      last_run = now(),
      last_error = ${safeError},
      step_results = ${safeStepResults}
  `);
}

// Create a new datasource
export async function create(name: string): Promise<void> {
  const dsPath = join(DATASOURCES_DIR, name);
  await mkdir(dsPath, { recursive: true });
  await mkdir(join(dsPath, "docs"), { recursive: true });
  await mkdir(join(dsPath, "sql"), { recursive: true });
  await mkdir(join(dsPath, "data"), { recursive: true });

  // Create default lore.md in docs/
  await writeFile(
    join(dsPath, "docs", "lore.md"),
    `# ${name}

## Overview
Describe what this datasource provides.

## Tables & Views
- \`schema.table_name\` - Description

## Key Metrics
- **Metric Name**: How to calculate

## Notes
Any gotchas or important details.
`
  );

  // Create a starter SQL file
  await writeFile(
    join(dsPath, "sql", "01-setup.sql"),
    `-- ${name} setup
-- Add your SQL statements here

CREATE SCHEMA IF NOT EXISTS ${name.replace(/-/g, "_")};
`
  );
}

// Save a doc file
export async function saveDoc(
  datasourceName: string,
  filename: string,
  content: string
): Promise<void> {
  const docPath = join(DATASOURCES_DIR, datasourceName, "docs", filename);
  await writeFile(docPath, content);
}

// Delete a doc file
export async function deleteDoc(
  datasourceName: string,
  filename: string
): Promise<void> {
  const docPath = join(DATASOURCES_DIR, datasourceName, "docs", filename);
  await rm(docPath);
}

// Create or update a SQL step
export async function saveStep(
  datasourceName: string,
  filename: string,
  sql: string
): Promise<void> {
  const sqlPath = join(DATASOURCES_DIR, datasourceName, "sql", filename);
  await writeFile(sqlPath, sql);
}

// Delete a SQL step
export async function deleteStep(
  datasourceName: string,
  filename: string
): Promise<void> {
  const sqlPath = join(DATASOURCES_DIR, datasourceName, "sql", filename);
  await rm(sqlPath);
}

// Rename a step (for reordering)
export async function renameStep(
  datasourceName: string,
  oldFilename: string,
  newFilename: string
): Promise<void> {
  const sqlDir = join(DATASOURCES_DIR, datasourceName, "sql");
  const oldPath = join(sqlDir, oldFilename);
  const newPath = join(sqlDir, newFilename);

  const content = await readFile(oldPath, "utf-8");
  await writeFile(newPath, content);
  await rm(oldPath);
}

// Delete entire datasource
export async function remove(name: string): Promise<void> {
  const dsPath = join(DATASOURCES_DIR, name);
  await rm(dsPath, { recursive: true, force: true });

  // Remove metadata
  await execute(`
    DELETE FROM lorebi.datasource_metadata
    WHERE name = '${escapeString(name)}'
  `);
}

// Run a datasource (all steps in order)
export async function run(name: string): Promise<RunOutput> {
  const ds = await load(name);
  if (!ds) {
    return {
      success: false,
      error: `Datasource '${name}' not found`,
      stepResults: [],
      totalDuration: 0,
    };
  }

  if (ds.steps.length === 0) {
    return {
      success: false,
      error: "No SQL steps to run",
      stepResults: [],
      totalDuration: 0,
    };
  }

  const stepResults: StepResult[] = [];
  const stepMetadata: Record<string, { lastRun: string; success: boolean; error?: string }> = {};
  const totalStart = performance.now();
  let overallSuccess = true;
  let overallError: string | null = null;

  for (const step of ds.steps) {
    const stepStart = performance.now();
    const logs: string[] = [`Executing ${step.filename}...`];

    try {
      // Split and execute statements
      const statements = splitStatements(step.sql);

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i].trim();
        if (!stmt || stmt.startsWith("--")) continue;

        const stmtStart = performance.now();
        const upperStmt = stmt.toUpperCase();

        if (upperStmt.startsWith("SELECT")) {
          const result = await query(stmt);
          logs.push(`  [${i + 1}] SELECT: ${result.rowCount} rows (${Math.round(performance.now() - stmtStart)}ms)`);
        } else {
          await execute(stmt);
          const stmtType = upperStmt.split(/\s+/)[0];
          logs.push(`  [${i + 1}] ${stmtType} (${Math.round(performance.now() - stmtStart)}ms)`);
        }
      }

      const duration = Math.round(performance.now() - stepStart);
      logs.push(`✓ ${step.filename} completed in ${duration}ms`);

      stepResults.push({
        filename: step.filename,
        success: true,
        logs,
        duration,
      });

      stepMetadata[step.filename] = {
        lastRun: new Date().toISOString(),
        success: true,
      };
    } catch (error: any) {
      const duration = Math.round(performance.now() - stepStart);
      const errorMsg = error.message || String(error);
      logs.push(`✗ ${step.filename} failed: ${errorMsg}`);

      stepResults.push({
        filename: step.filename,
        success: false,
        error: errorMsg,
        logs,
        duration,
      });

      stepMetadata[step.filename] = {
        lastRun: new Date().toISOString(),
        success: false,
        error: errorMsg,
      };

      overallSuccess = false;
      overallError = `Step ${step.filename} failed: ${errorMsg}`;
      break; // Stop on first error
    }
  }

  const totalDuration = Math.round(performance.now() - totalStart);

  // Update metadata
  await updateMetadata(name, new Date(), overallError, stepMetadata);

  return {
    success: overallSuccess,
    error: overallError || undefined,
    stepResults,
    totalDuration,
  };
}

// Run a single step
export async function runStep(
  datasourceName: string,
  filename: string
): Promise<StepResult> {
  const ds = await load(datasourceName);
  if (!ds) {
    return {
      filename,
      success: false,
      error: `Datasource '${datasourceName}' not found`,
      logs: [],
      duration: 0,
    };
  }

  const step = ds.steps.find((s) => s.filename === filename);
  if (!step) {
    return {
      filename,
      success: false,
      error: `Step '${filename}' not found`,
      logs: [],
      duration: 0,
    };
  }

  const stepStart = performance.now();
  const logs: string[] = [`Executing ${step.filename}...`];

  try {
    const statements = splitStatements(step.sql);

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i].trim();
      if (!stmt || stmt.startsWith("--")) continue;

      const stmtStart = performance.now();
      const upperStmt = stmt.toUpperCase();

      if (upperStmt.startsWith("SELECT")) {
        const result = await query(stmt);
        logs.push(`  [${i + 1}] SELECT: ${result.rowCount} rows (${Math.round(performance.now() - stmtStart)}ms)`);
      } else {
        await execute(stmt);
        const stmtType = upperStmt.split(/\s+/)[0];
        logs.push(`  [${i + 1}] ${stmtType} (${Math.round(performance.now() - stmtStart)}ms)`);
      }
    }

    const duration = Math.round(performance.now() - stepStart);
    logs.push(`✓ ${step.filename} completed in ${duration}ms`);

    return { filename, success: true, logs, duration };
  } catch (error: any) {
    const duration = Math.round(performance.now() - stepStart);
    const errorMsg = error.message || String(error);
    logs.push(`✗ ${step.filename} failed: ${errorMsg}`);

    return { filename, success: false, error: errorMsg, logs, duration };
  }
}

// Helper: escape string for SQL
function escapeString(str: string): string {
  return str.replace(/'/g, "''");
}

// Helper: split SQL into statements
function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inString = false;
  let stringChar = "";
  let i = 0;

  while (i < sql.length) {
    const char = sql[i];

    if ((char === "'" || char === '"') && (i === 0 || sql[i - 1] !== "\\")) {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        if (i + 1 < sql.length && sql[i + 1] === char) {
          current += char;
          i++;
        } else {
          inString = false;
        }
      }
    }

    if (char === ";" && !inString) {
      if (current.trim()) {
        statements.push(current.trim());
      }
      current = "";
    } else {
      current += char;
    }

    i++;
  }

  if (current.trim()) {
    statements.push(current.trim());
  }

  return statements;
}
