import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { ATTRIBUTION } from "../src/attribution.js";
import { calculateTrueSolar } from "../src/engine.js";
import { calculateInputSchema } from "../src/schema.js";
import { createMcpServer, SERVER_NAME, SERVER_VERSION, TOOL_NAME } from "../src/server.js";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

async function handleCalculate(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return json(
      { error: "method_not_allowed" },
      405,
      { ...CORS_HEADERS, Allow: "POST, OPTIONS" },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400, CORS_HEADERS);
  }

  const parsed = calculateInputSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      {
        error: "invalid_request",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      400,
      CORS_HEADERS,
    );
  }

  return json(calculateTrueSolar(parsed.data), 200, CORS_HEADERS);
}

async function handleMcp(request: Request): Promise<Response> {
  // Stateless Streamable HTTP: a fresh server and transport per request keeps
  // Workers isolates free of cross-request session state.
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/mcp") {
      return handleMcp(request);
    }
    if (url.pathname === "/api/calculate") {
      return handleCalculate(request);
    }
    if (url.pathname === "/" || url.pathname === "/health") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return json({ error: "method_not_allowed" }, 405, { Allow: "GET, HEAD" });
      }
      return json({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description:
          "Our MCP server for traditional Four Pillars of Destiny calculations is open source on GitHub. BaZi Brief's editorial reports and web-based services remain proprietary.",
        tool: TOOL_NAME,
        endpoints: {
          mcp: "POST /mcp",
          calculate: "POST /api/calculate",
        },
        attribution: ATTRIBUTION,
      });
    }
    return json({ error: "not_found" }, 404);
  },
};
