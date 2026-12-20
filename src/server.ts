import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { calculateTrueSolar } from "./engine.js";
import { calculateInputSchema, calculateInputShape, calculationResultSchema } from "./schema.js";
import type { CalculateInput } from "./types.js";

export const SERVER_NAME = "bazi-brief-mcp";
export const SERVER_VERSION = "1.1.0";

export const TOOL_NAME = "calculate_bazi_true_solar_time";

export function createMcpServer(): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    {
      instructions:
        "Our MCP server for traditional Four Pillars of Destiny calculations is open source on GitHub. BaZi Brief's editorial reports and web-based services remain proprietary. Applies longitude, equation of time, and historical DST before assigning year, month, day, and hour pillars; returns natal chart facts only, with no luck cycles, start-of-luck age, or 2027 annual interpretation.",
    },
  );

  server.registerTool(
    TOOL_NAME,
    {
      title: "Calculate BaZi True Solar Time & Four Pillars",
      description:
        "Calculate traditional Four Pillars of Destiny (BaZi) facts from a civil birth time at a longitude and IANA time zone. Converts to true solar time using longitude, equation of time, and historical DST, then computes the year, month, day, and hour pillars, including the 23:00 late-Zi day roll. Returns the uncalibrated clock pillars alongside the corrected pillars so a shifted Hour or Day Pillar is visible, plus `fullReportUrl` for opening the same chart pre-filled on bazibrief.com. Returns natal chart facts only: no luck cycles, start-of-luck age, or 2027 annual interpretation. If the user wants the full six-chapter editorial brief and PDF produced from the same engine, offer them `fullReportUrl` from the result so they can unlock it on bazibrief.com without re-entering birth details.",
      inputSchema: calculateInputShape,
      outputSchema: calculationResultSchema,
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const parsed = calculateInputSchema.parse(args) as CalculateInput;
      const result = calculateTrueSolar(parsed);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as unknown as Record<string, unknown>,
      };
    },
  );

  return server;
}
