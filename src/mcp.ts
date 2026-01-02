import { tools, getToolDefinitions } from "./tools";

interface MCPRequest {
  jsonrpc: string;
  id?: string | number;
  method: string;
  params?: any;
}

interface MCPResponse {
  jsonrpc: string;
  id?: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

function jsonResponse(data: MCPResponse, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export async function mcpHandler(req: Request): Promise<Response> {
  // Handle SSE connection for tool definitions
  if (req.method === "GET") {
    const toolList = getToolDefinitions();

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        // Send tool definitions
        const data = JSON.stringify({
          jsonrpc: "2.0",
          method: "tools/list",
          params: { tools: toolList },
        });

        controller.enqueue(encoder.encode(`data: ${data}\n\n`));

        // Keep connection alive with periodic heartbeats
        const heartbeat = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(`: heartbeat\n\n`));
          } catch {
            clearInterval(heartbeat);
          }
        }, 30000);

        // Clean up on close
        req.signal.addEventListener("abort", () => {
          clearInterval(heartbeat);
          controller.close();
        });
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  // Handle tool calls via POST
  if (req.method === "POST") {
    try {
      const body: MCPRequest = await req.json();
      const { id, method, params } = body;

      if (method !== "tools/call") {
        return jsonResponse({
          jsonrpc: "2.0",
          id,
          error: {
            code: -32601,
            message: "Method not found",
          },
        });
      }

      const tool = tools[params?.name];
      if (!tool) {
        return jsonResponse({
          jsonrpc: "2.0",
          id,
          error: {
            code: -32602,
            message: `Unknown tool: ${params?.name}`,
          },
        });
      }

      try {
        const result = await tool.handler(params.arguments || {});
        return jsonResponse({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(result),
              },
            ],
          },
        });
      } catch (error: any) {
        return jsonResponse({
          jsonrpc: "2.0",
          id,
          error: {
            code: -32000,
            message: error.message || "Tool execution failed",
            data: {
              tool: params?.name,
            },
          },
        });
      }
    } catch (error: any) {
      return jsonResponse({
        jsonrpc: "2.0",
        error: {
          code: -32700,
          message: "Parse error",
        },
      });
    }
  }

  // Handle preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  return new Response("Method not allowed", { status: 405 });
}
