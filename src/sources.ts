import { query, execute } from "./db";

export interface Source {
  name: string;
  lore: string | null;
  sql: string;
  created_at: string;
  last_run: string | null;
  last_error: string | null;
}

export interface SourceInput {
  name: string;
  lore?: string;
  sql: string;
}

function escapeString(str: string): string {
  return str.replace(/'/g, "''");
}

function serializeDate(value: any): string | null {
  if (!value) return null;
  if (typeof value === "bigint") {
    return new Date(Number(value) / 1000).toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value.toISOString === "function") {
    return value.toISOString();
  }
  return String(value);
}

export async function list(): Promise<Source[]> {
  const result = await query(`
    SELECT name, lore, sql, created_at, last_run, last_error
    FROM lorebi.sources
    ORDER BY name
  `);

  return result.rows.map((row) => ({
    name: row[0],
    lore: row[1],
    sql: row[2],
    created_at: serializeDate(row[3]) || "",
    last_run: serializeDate(row[4]),
    last_error: row[5],
  }));
}

export async function load(name: string): Promise<Source | null> {
  const safeName = escapeString(name);
  const result = await query(`
    SELECT name, lore, sql, created_at, last_run, last_error
    FROM lorebi.sources
    WHERE name = '${safeName}'
  `);

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    name: row[0],
    lore: row[1],
    sql: row[2],
    created_at: serializeDate(row[3]) || "",
    last_run: serializeDate(row[4]),
    last_error: row[5],
  };
}

export async function create(input: SourceInput): Promise<void> {
  const safeName = escapeString(input.name);
  const safeSql = escapeString(input.sql);
  const safeLore = input.lore ? `'${escapeString(input.lore)}'` : "NULL";

  await execute(`
    INSERT INTO lorebi.sources (name, lore, sql)
    VALUES ('${safeName}', ${safeLore}, '${safeSql}')
  `);
}

export async function update(name: string, input: Partial<SourceInput>): Promise<void> {
  const safeName = escapeString(name);
  const updates: string[] = [];

  if (input.sql !== undefined) {
    updates.push(`sql = '${escapeString(input.sql)}'`);
  }
  if (input.lore !== undefined) {
    updates.push(`lore = ${input.lore ? `'${escapeString(input.lore)}'` : "NULL"}`);
  }

  if (updates.length === 0) return;

  await execute(`
    UPDATE lorebi.sources
    SET ${updates.join(", ")}
    WHERE name = '${safeName}'
  `);
}

export async function remove(name: string): Promise<void> {
  const safeName = escapeString(name);
  await execute(`DELETE FROM lorebi.sources WHERE name = '${safeName}'`);
}

export interface RunOutput {
  success: boolean;
  error?: string;
  logs: string[];
  duration: number;
}

export async function run(name: string): Promise<RunOutput> {
  const source = await load(name);
  if (!source) {
    return { success: false, error: `Source '${name}' not found`, logs: [], duration: 0 };
  }

  const safeName = escapeString(name);
  const logs: string[] = [];
  const startTime = performance.now();

  try {
    // Split SQL into statements and execute each
    const statements = splitStatements(source.sql);
    logs.push(`Executing ${statements.length} statement(s)...`);

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i].trim();
      if (!stmt) continue;

      const stmtStart = performance.now();
      const upperStmt = stmt.toUpperCase();

      // Determine statement type for logging
      if (upperStmt.startsWith("CREATE")) {
        await execute(stmt);
        logs.push(`[${i + 1}] CREATE executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("DROP")) {
        await execute(stmt);
        logs.push(`[${i + 1}] DROP executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("COPY")) {
        await execute(stmt);
        logs.push(`[${i + 1}] COPY executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("ATTACH")) {
        await execute(stmt);
        logs.push(`[${i + 1}] ATTACH executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("INSERT")) {
        await execute(stmt);
        logs.push(`[${i + 1}] INSERT executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("UPDATE")) {
        await execute(stmt);
        logs.push(`[${i + 1}] UPDATE executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("DELETE")) {
        await execute(stmt);
        logs.push(`[${i + 1}] DELETE executed (${Math.round(performance.now() - stmtStart)}ms)`);
      } else if (upperStmt.startsWith("SELECT")) {
        // For SELECT, run as query and show row count
        const result = await query(stmt);
        logs.push(`[${i + 1}] SELECT returned ${result.rowCount} rows (${Math.round(performance.now() - stmtStart)}ms)`);
      } else {
        // Generic execution
        await execute(stmt);
        logs.push(`[${i + 1}] Statement executed (${Math.round(performance.now() - stmtStart)}ms)`);
      }
    }

    const duration = Math.round(performance.now() - startTime);
    logs.push(`✓ Completed successfully in ${duration}ms`);

    // Update last_run timestamp
    await execute(`
      UPDATE lorebi.sources
      SET last_run = now(), last_error = NULL
      WHERE name = '${safeName}'
    `);

    return { success: true, logs, duration };
  } catch (error: any) {
    const errorMsg = error.message || String(error);
    const duration = Math.round(performance.now() - startTime);
    logs.push(`✗ Error: ${errorMsg}`);

    // Update last_error
    await execute(`
      UPDATE lorebi.sources
      SET last_run = now(), last_error = '${escapeString(errorMsg)}'
      WHERE name = '${safeName}'
    `);

    return { success: false, error: errorMsg, logs, duration };
  }
}

// Simple statement splitter (handles basic cases)
function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inString = false;
  let stringChar = "";
  let i = 0;

  while (i < sql.length) {
    const char = sql[i];

    // Handle string literals
    if ((char === "'" || char === '"') && (i === 0 || sql[i - 1] !== "\\")) {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        // Check for escaped quote (doubled)
        if (i + 1 < sql.length && sql[i + 1] === char) {
          current += char;
          i++;
        } else {
          inString = false;
        }
      }
    }

    // Handle statement separator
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

  // Add final statement if any
  if (current.trim()) {
    statements.push(current.trim());
  }

  return statements;
}
