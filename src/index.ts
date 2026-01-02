import { Elysia, t } from "elysia";
import { readFileSync, existsSync, statSync } from "node:fs";
import { initDb, query, validateReadOnly, listTables, describeTable, sampleTable } from "./db";
import * as dashboards from "./dashboards";
import * as datasources from "./datasources";
import { mcpHandler } from "./mcp";

const isDev = process.env.NODE_ENV !== "production";
const assetsDir = isDev ? "frontend" : "dist";

// For dev mode, import HTML bundle at startup (Bun handles TypeScript bundling)
// @ts-ignore - Bun HTML import
const devHtmlBundle = isDev ? (await import("../frontend/index.html")).default : null;

// In production, read the pre-built HTML
const indexHtmlContent = isDev ? null : readFileSync(`${assetsDir}/index.html`, "utf-8");

// MIME types for static files (only needed for production)
const mimeTypes: Record<string, string> = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

const getMimeType = (path: string): string => {
  const ext = path.substring(path.lastIndexOf("."));
  return mimeTypes[ext] || "application/octet-stream";
};

// Initialize database
await initDb();
await datasources.initMetadataTable();

// Create Elysia app for API routes
const api = new Elysia({ prefix: "/api" })
  // Health check
  .get("/health", async () => {
    try {
      await query("SELECT 1");
      return {
        status: "healthy",
        version: "0.1.0",
        uptime: process.uptime(),
        checks: {
          database: "ok",
        },
      };
    } catch (error: any) {
      return {
        status: "unhealthy",
        checks: {
          database: `error: ${error.message}`,
        },
      };
    }
  })

  // Query endpoint
  .post(
    "/query",
    async ({ body, set }) => {
      try {
        validateReadOnly(body.sql);
        const result = await query(body.sql);
        return result;
      } catch (error: any) {
        set.status = error.message.includes("not allowed") ? 403 : 400;
        return {
          error: {
            code: error.message.includes("not allowed")
              ? "PERMISSION_ERROR"
              : "QUERY_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      body: t.Object({
        sql: t.String(),
      }),
    }
  )

  // List tables
  .get("/tables", async () => {
    const tables = await listTables();
    return { tables };
  })

  // Describe table
  .get(
    "/tables/:name",
    async ({ params, set }) => {
      try {
        const columns = await describeTable(params.name);
        const tables = await listTables();
        const tableInfo = tables.find((t) => t.name === params.name);
        return {
          name: params.name,
          type: tableInfo?.type || "UNKNOWN",
          columns,
        };
      } catch (error: any) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Table '${params.name}' not found`,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // Sample table data
  .get(
    "/tables/:name/sample",
    async ({ params, query: queryParams, set }) => {
      try {
        const limit = queryParams.limit ? parseInt(queryParams.limit as string) : 10;
        const result = await sampleTable(params.name, limit);
        return {
          columns: result.columns,
          rows: result.rows,
        };
      } catch (error: any) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Table '${params.name}' not found`,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // List dashboards
  .get("/dashboards", async () => {
    const list = await dashboards.list();
    return { dashboards: list };
  })

  // Get dashboard
  .get(
    "/dashboards/:name",
    async ({ params, set }) => {
      const dashboard = await dashboards.load(params.name);
      if (!dashboard) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Dashboard '${params.name}' not found`,
          },
        };
      }
      return {
        meta: {
          name: dashboard.name,
          title: dashboard.title,
          description: dashboard.description,
          tags: dashboard.tags,
          created: dashboard.created_at,
          modified: dashboard.modified_at,
        },
        spec: dashboard.spec,
      };
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // Create dashboard
  .post(
    "/dashboards",
    async ({ body, set }) => {
      try {
        // Check if dashboard already exists
        const existing = await dashboards.load(body.name);
        if (existing) {
          set.status = 409;
          return {
            error: {
              code: "CONFLICT",
              message: `Dashboard '${body.name}' already exists`,
            },
          };
        }

        await dashboards.save(body.name, body.spec, {
          title: body.title,
          description: body.description,
          tags: body.tags,
          created_by: "api",
        });

        set.status = 201;
        return {
          created: true,
          name: body.name,
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      body: t.Object({
        name: t.String(),
        title: t.String(),
        description: t.Optional(t.String()),
        tags: t.Optional(t.Array(t.String())),
        spec: t.Any(),
      }),
    }
  )

  // Update dashboard
  .put(
    "/dashboards/:name",
    async ({ params, body, set }) => {
      try {
        const existing = await dashboards.load(params.name);
        if (!existing) {
          set.status = 404;
          return {
            error: {
              code: "NOT_FOUND",
              message: `Dashboard '${params.name}' not found`,
            },
          };
        }

        await dashboards.save(params.name, body.spec || existing.spec, {
          title: body.title || existing.title,
          description: body.description ?? existing.description,
          tags: body.tags ?? existing.tags,
          created_by: "api",
        });

        return {
          updated: true,
          name: params.name,
          modified: new Date().toISOString(),
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
      }),
      body: t.Object({
        title: t.Optional(t.String()),
        description: t.Optional(t.String()),
        tags: t.Optional(t.Array(t.String())),
        spec: t.Optional(t.Any()),
      }),
    }
  )

  // Delete dashboard
  .delete(
    "/dashboards/:name",
    async ({ params, set }) => {
      const existing = await dashboards.load(params.name);
      if (!existing) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Dashboard '${params.name}' not found`,
          },
        };
      }

      await dashboards.remove(params.name);
      return {
        deleted: true,
        name: params.name,
      };
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // === Datasources API ===

  // List datasources
  .get("/datasources", async () => {
    const list = await datasources.list();
    return { datasources: list };
  })

  // Get datasource
  .get(
    "/datasources/:name",
    async ({ params, set }) => {
      const ds = await datasources.load(params.name);
      if (!ds) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Datasource '${params.name}' not found`,
          },
        };
      }
      return ds;
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // Create datasource
  .post(
    "/datasources",
    async ({ body, set }) => {
      try {
        const existing = await datasources.load(body.name);
        if (existing) {
          set.status = 409;
          return {
            error: {
              code: "CONFLICT",
              message: `Datasource '${body.name}' already exists`,
            },
          };
        }

        await datasources.create(body.name);
        set.status = 201;
        return { created: true, name: body.name };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      body: t.Object({
        name: t.String(),
      }),
    }
  )

  // Save a doc file
  .put(
    "/datasources/:name/docs/:filename",
    async ({ params, body, set }) => {
      try {
        const existing = await datasources.load(params.name);
        if (!existing) {
          set.status = 404;
          return {
            error: {
              code: "NOT_FOUND",
              message: `Datasource '${params.name}' not found`,
            },
          };
        }

        await datasources.saveDoc(params.name, params.filename, body.content);
        return { saved: true, filename: params.filename };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
        filename: t.String(),
      }),
      body: t.Object({
        content: t.String(),
      }),
    }
  )

  // Delete a doc file
  .delete(
    "/datasources/:name/docs/:filename",
    async ({ params, set }) => {
      try {
        await datasources.deleteDoc(params.name, params.filename);
        return { deleted: true, filename: params.filename };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
        filename: t.String(),
      }),
    }
  )

  // Save a SQL step
  .put(
    "/datasources/:name/sql/:filename",
    async ({ params, body, set }) => {
      try {
        const existing = await datasources.load(params.name);
        if (!existing) {
          set.status = 404;
          return {
            error: {
              code: "NOT_FOUND",
              message: `Datasource '${params.name}' not found`,
            },
          };
        }

        await datasources.saveStep(params.name, params.filename, body.sql);
        return { saved: true, filename: params.filename };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
        filename: t.String(),
      }),
      body: t.Object({
        sql: t.String(),
      }),
    }
  )

  // Delete a SQL step
  .delete(
    "/datasources/:name/sql/:filename",
    async ({ params, set }) => {
      try {
        await datasources.deleteStep(params.name, params.filename);
        return { deleted: true, filename: params.filename };
      } catch (error: any) {
        set.status = 400;
        return {
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
          },
        };
      }
    },
    {
      params: t.Object({
        name: t.String(),
        filename: t.String(),
      }),
    }
  )

  // Run all steps in datasource
  .post(
    "/datasources/:name/run",
    async ({ params, set }) => {
      const result = await datasources.run(params.name);
      if (!result.success) {
        set.status = result.error?.includes("not found") ? 404 : 400;
        return {
          error: {
            code: result.error?.includes("not found") ? "NOT_FOUND" : "EXECUTION_ERROR",
            message: result.error,
          },
          stepResults: result.stepResults,
          totalDuration: result.totalDuration,
        };
      }
      return {
        success: true,
        name: params.name,
        stepResults: result.stepResults,
        totalDuration: result.totalDuration,
      };
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )

  // Run a single step
  .post(
    "/datasources/:name/sql/:filename/run",
    async ({ params, set }) => {
      const result = await datasources.runStep(params.name, params.filename);
      if (!result.success) {
        set.status = 400;
        return {
          error: {
            code: "EXECUTION_ERROR",
            message: result.error,
          },
          ...result,
        };
      }
      return result;
    },
    {
      params: t.Object({
        name: t.String(),
        filename: t.String(),
      }),
    }
  )

  // Delete datasource
  .delete(
    "/datasources/:name",
    async ({ params, set }) => {
      const existing = await datasources.load(params.name);
      if (!existing) {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: `Datasource '${params.name}' not found`,
          },
        };
      }

      await datasources.remove(params.name);
      return { deleted: true, name: params.name };
    },
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  );

// Use Bun.serve with routes for HTML bundling in dev mode
const server = Bun.serve({
  port: 3000,
  // Enable development mode for HMR and dev assets
  development: isDev,
  // In dev mode, use routes with HTML bundle for automatic TypeScript bundling
  routes: isDev && devHtmlBundle ? {
    "/": devHtmlBundle,
    "/index.html": devHtmlBundle,
  } : {},
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname;

    // In dev mode, Bun handles /_bun/ paths internally - we should never see them here
    // But if we do, return undefined to let Bun's default handler process them
    if (isDev && pathname.startsWith("/_bun/")) {
      return undefined as any;
    }

    // Handle MCP endpoint
    if (pathname === "/mcp") {
      return mcpHandler(req);
    }

    // Handle API routes with Elysia
    if (pathname.startsWith("/api")) {
      return api.handle(req);
    }

    // In dev mode, serve static assets and handle SPA fallback
    if (isDev) {
      // For static assets (images, etc), serve directly
      const filePath = `${assetsDir}${pathname}`;
      if (existsSync(filePath) && statSync(filePath).isFile()) {
        return new Response(Bun.file(filePath));
      }

      // SPA fallback - for non-file routes, redirect to root (handled by routes)
      if (!pathname.includes(".")) {
        return Response.redirect(new URL("/", req.url), 302);
      }

      return new Response("Not Found", { status: 404 });
    }

    // Production mode - use pre-read content
    if (pathname === "/" || pathname === "/index.html") {
      return new Response(indexHtmlContent, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    // Serve static files from dist directory
    const filePath = `${assetsDir}${pathname}`;
    if (existsSync(filePath) && statSync(filePath).isFile()) {
      const content = readFileSync(filePath);
      return new Response(content, {
        headers: { "Content-Type": getMimeType(pathname) },
      });
    }

    // Fallback: serve index.html for SPA routing
    return new Response(indexHtmlContent, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
});

console.log(`🦊 LoreBI running at http://${server.hostname}:${server.port}`);

export type App = typeof api;
