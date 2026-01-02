import * as db from "./db";

export interface DashboardMeta {
  name: string;
  title: string;
  description?: string;
  tags?: string[];
  created_at: string;
  created_by?: string;
  modified_at?: string;
  modified_by?: string;
}

export interface Dashboard extends DashboardMeta {
  spec: object;
}

function serializeDate(value: any): string | null {
  if (!value) return null;
  if (typeof value === "bigint") {
    // DuckDB timestamps are microseconds since epoch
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

export async function list(): Promise<DashboardMeta[]> {
  const result = await db.query(`
    SELECT name, title, description, tags, created_at, created_by, modified_at, modified_by
    FROM lorebi.dashboards
    ORDER BY COALESCE(modified_at, created_at) DESC
  `);

  return result.rows.map((row) => ({
    name: row[0],
    title: row[1],
    description: row[2],
    tags: row[3],
    created_at: serializeDate(row[4]) || "",
    created_by: row[5],
    modified_at: serializeDate(row[6]),
    modified_by: row[7],
  }));
}

export async function load(name: string): Promise<Dashboard | null> {
  // Validate name
  if (!/^[a-z][a-z0-9-]{2,63}$/.test(name)) {
    throw new Error(`Invalid dashboard name: ${name}`);
  }

  const result = await db.query(`
    SELECT name, title, description, spec, tags, created_at, created_by, modified_at, modified_by
    FROM lorebi.dashboards
    WHERE name = '${name.replace(/'/g, "''")}'
  `);

  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];
  return {
    name: row[0],
    title: row[1],
    description: row[2],
    spec: typeof row[3] === "string" ? JSON.parse(row[3]) : row[3],
    tags: row[4],
    created_at: serializeDate(row[5]) || "",
    created_by: row[6],
    modified_at: serializeDate(row[7]),
    modified_by: row[8],
  };
}

export async function save(
  name: string,
  spec: object,
  options: {
    title?: string;
    description?: string;
    tags?: string[];
    created_by?: string;
  } = {}
): Promise<{ saved: boolean; name: string }> {
  // Validate name
  if (!/^[a-z][a-z0-9-]{2,63}$/.test(name)) {
    throw new Error(
      `Invalid dashboard name: ${name}. Must be 3-64 characters, start with a letter, and contain only lowercase letters, numbers, and hyphens.`
    );
  }

  const title = options.title || name;
  const description = options.description || null;
  const tags = options.tags || [];
  const created_by = options.created_by || "api";
  const specJson = JSON.stringify(spec);

  // Check if dashboard exists
  const existing = await load(name);

  if (existing) {
    // Update
    await db.execute(`
      UPDATE lorebi.dashboards
      SET
        title = '${title.replace(/'/g, "''")}',
        description = ${description ? `'${description.replace(/'/g, "''")}'` : "NULL"},
        spec = '${specJson.replace(/'/g, "''")}',
        tags = ARRAY[${tags.map((t) => `'${t.replace(/'/g, "''")}'`).join(",")}]::VARCHAR[],
        modified_at = now(),
        modified_by = '${created_by.replace(/'/g, "''")}'
      WHERE name = '${name.replace(/'/g, "''")}'
    `);
  } else {
    // Insert
    await db.execute(`
      INSERT INTO lorebi.dashboards (name, title, description, spec, tags, created_by)
      VALUES (
        '${name.replace(/'/g, "''")}',
        '${title.replace(/'/g, "''")}',
        ${description ? `'${description.replace(/'/g, "''")}'` : "NULL"},
        '${specJson.replace(/'/g, "''")}',
        ARRAY[${tags.map((t) => `'${t.replace(/'/g, "''")}'`).join(",")}]::VARCHAR[],
        '${created_by.replace(/'/g, "''")}'
      )
    `);
  }

  return { saved: true, name };
}

export async function remove(
  name: string
): Promise<{ deleted: boolean; name: string }> {
  // Validate name
  if (!/^[a-z][a-z0-9-]{2,63}$/.test(name)) {
    throw new Error(`Invalid dashboard name: ${name}`);
  }

  await db.execute(`
    DELETE FROM lorebi.dashboards
    WHERE name = '${name.replace(/'/g, "''")}'
  `);

  return { deleted: true, name };
}
