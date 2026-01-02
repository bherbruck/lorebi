import * as db from "./db";
import * as dashboards from "./dashboards";

export interface Tool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, any>;
    required: string[];
  };
  handler: (args: any) => Promise<any>;
}

export const tools: Record<string, Tool> = {
  query: {
    name: "query",
    description:
      "Execute a SQL query against the data warehouse. Returns results as JSON.",
    inputSchema: {
      type: "object",
      properties: {
        sql: {
          type: "string",
          description: "The SQL query to execute",
        },
      },
      required: ["sql"],
    },
    handler: async ({ sql }: { sql: string }) => {
      db.validateReadOnly(sql);
      return db.query(sql);
    },
  },

  list_tables: {
    name: "list_tables",
    description: "List all available tables and views in the data warehouse.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
    handler: async () => {
      return db.listTables();
    },
  },

  describe_table: {
    name: "describe_table",
    description: "Get column names and types for a specific table.",
    inputSchema: {
      type: "object",
      properties: {
        table: {
          type: "string",
          description: "The name of the table to describe",
        },
      },
      required: ["table"],
    },
    handler: async ({ table }: { table: string }) => {
      return db.describeTable(table);
    },
  },

  save_dashboard: {
    name: "save_dashboard",
    description: "Save a Mosaic visualization specification as a named dashboard.",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Unique name for the dashboard (used as filename)",
        },
        spec: {
          type: "object",
          description: "Mosaic specification object",
        },
        title: {
          type: "string",
          description: "Human-readable title for the dashboard",
        },
        description: {
          type: "string",
          description: "Human-readable description of the dashboard",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Tags for categorization",
        },
      },
      required: ["name", "spec"],
    },
    handler: async ({
      name,
      spec,
      title,
      description,
      tags,
    }: {
      name: string;
      spec: object;
      title?: string;
      description?: string;
      tags?: string[];
    }) => {
      return dashboards.save(name, spec, {
        title,
        description,
        tags,
        created_by: "claude",
      });
    },
  },

  list_dashboards: {
    name: "list_dashboards",
    description: "List all saved dashboards with their metadata.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
    handler: async () => {
      return dashboards.list();
    },
  },

  load_dashboard: {
    name: "load_dashboard",
    description: "Load a saved dashboard specification by name.",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Name of the dashboard to load",
        },
      },
      required: ["name"],
    },
    handler: async ({ name }: { name: string }) => {
      const dashboard = await dashboards.load(name);
      if (!dashboard) {
        throw new Error(`Dashboard '${name}' not found`);
      }
      return dashboard;
    },
  },

  delete_dashboard: {
    name: "delete_dashboard",
    description: "Delete a saved dashboard by name.",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Name of the dashboard to delete",
        },
      },
      required: ["name"],
    },
    handler: async ({ name }: { name: string }) => {
      return dashboards.remove(name);
    },
  },
};

export function getToolDefinitions() {
  return Object.values(tools).map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  }));
}
