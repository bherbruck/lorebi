import { Elysia, t } from "elysia";
import { readFileSync, existsSync } from "node:fs";

const isDev = process.env.NODE_ENV !== "production";
const assetsDir = isDev ? "frontend" : "dist";

// Read HTML using Node's fs to completely bypass Bun's HTML processing
const indexHtmlContent = readFileSync(`${assetsDir}/index.html`, "utf-8");

// MIME types for static files
const mimeTypes: Record<string, string> = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
};

const getMimeType = (path: string): string => {
  const ext = path.substring(path.lastIndexOf("."));
  return mimeTypes[ext] || "application/octet-stream";
};

// Create Elysia app for API routes
const api = new Elysia({ prefix: "/api" })
  .get("/hello", () => ({
    message: "Hello, world!",
  }))
  .get(
    "/hello/:name",
    ({ params }) => ({
      message: `Hello, ${params.name}!`,
    }),
    {
      params: t.Object({
        name: t.String(),
      }),
    }
  )
  .post(
    "/echo",
    ({ body }) => ({
      received: body,
    }),
    {
      body: t.Object({
        message: t.String(),
      }),
    }
  );

// Use Bun.serve with custom static file handling
const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname;

    // Handle API routes with Elysia
    if (pathname.startsWith("/api")) {
      return api.handle(req);
    }

    // Serve index.html for root - return as string to avoid HTML reprocessing
    if (pathname === "/" || pathname === "/index.html") {
      return new Response(indexHtmlContent, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    // Serve static files from assets directory using node:fs
    const filePath = `${assetsDir}${pathname}`;

    if (existsSync(filePath)) {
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

console.log(`🦊 Server running at http://${server.hostname}:${server.port}`);

export type App = typeof api;
