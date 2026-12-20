import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SERVER_NAME, SERVER_VERSION, TOOL_NAME } from "../src/server.js";

const cliPath = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

describe("built stdio CLI", () => {
  it("initializes, lists tools, and calculates a chart over stdio", async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [cliPath],
      stderr: "pipe",
    });
    const client = new Client({ name: "vitest-stdio-client", version: "1.0.0" });

    await client.connect(transport);
    try {
      expect(client.getServerVersion()).toEqual({
        name: SERVER_NAME,
        version: SERVER_VERSION,
      });

      const listed = await client.listTools();
      const tool = listed.tools.find((entry) => entry.name === TOOL_NAME);
      expect(tool).toBeDefined();
      expect(tool?.description).toContain("traditional Four Pillars of Destiny");
      expect(tool?.description).toContain("no luck cycles");
      const properties = tool?.inputSchema.properties as Record<string, { description?: string }>;
      expect(properties.birthDate?.description).toContain("YYYY-MM-DD");
      expect(properties.birthTime?.description).toContain("24-hour");
      expect(properties.longitude?.description).toContain("east is positive");
      expect(properties.timezone?.description).toContain("IANA");
      expect(properties.gender?.description).toContain("prefilled bazibrief.com report URL");
      expect(properties.cityName?.description).toContain("Optional display label");

      const response = await client.callTool({
        name: TOOL_NAME,
        arguments: {
          birthDate: "1990-07-14",
          birthTime: "11:30",
          longitude: -0.1276,
          timezone: "Europe/London",
          gender: "female",
          cityName: "London",
        },
      });
      expect(response.isError).not.toBe(true);
      const structured = response.structuredContent as Record<string, any>;
      expect(structured.trueSolarTime).toBe("1990-07-14 10:24");
      expect(structured.fourPillars.day.tenGod).toBe("日主");
      expect(structured.fullReportUrl).toContain("bazibrief.com/?");
      expect(structured.fullReportUrl).toContain("utm_source=mcp");
      expect(structured).not.toHaveProperty("full_report_url");
    } finally {
      await client.close();
    }
  }, 30_000);
});
