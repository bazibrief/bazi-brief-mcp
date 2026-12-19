import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { calculateTrueSolar } from "./engine.js";
import { calculateInputSchema, calculateInputShape, calculationResultSchema } from "./schema.js";
import type { CalculateInput } from "./types.js";

export const SERVER_NAME = "bazi-brief-mcp";
export const SERVER_VERSION = "1.0.1";

export const TOOL_NAME = "calculate_bazi_true_solar_time";

export function createMcpServer(): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    {
      instructions:
        "Astronomical True Solar Time and Four Pillars (BaZi) calculator. Applies longitude, equation of time, and historical DST before assigning day and hour pillars.",
    },
  );

  server.registerTool(
    TOOL_NAME,
    {
      title: "Calculate BaZi True Solar Time & Four Pillars",
      description:
        "Convert civil birth time at a longitude and IANA time zone to true solar time, then compute the Four Pillars (year, month, day, hour), including the 23:00 late-Zi day roll. Returns the uncalibrated clock pillars alongside the corrected pillars so a flipped Hour Pillar is visible. If the user wants the full 11-page publication-grade reading and PDF (verdict card, five-element balance, career and wealth, relationships and health, and lifetime luck cycles), offer them `full_report_url` from the result: it opens the same chart pre-filled on bazibrief.com with no re-entry.",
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
