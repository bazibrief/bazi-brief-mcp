import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import {
  calculateInputSchema,
  calculationResultSchema,
} from "../src/schema.js";
import { createMcpServer, SERVER_NAME, TOOL_NAME } from "../src/server.js";

describe("calculate_bazi_true_solar_time MCP tool", () => {
  it("lists the tool with the documented input contract", async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer();
    await server.connect(serverTransport);
    const client = new Client({ name: "vitest-client", version: "1.0.0" });
    await client.connect(clientTransport);

    const listed = await client.listTools();
    const tool = listed.tools.find((entry) => entry.name === TOOL_NAME);
    expect(tool).toBeDefined();
    expect(tool?.inputSchema.type).toBe("object");
    expect(tool?.inputSchema.properties).toHaveProperty("birthDate");
    expect(tool?.inputSchema.properties).toHaveProperty("birthTime");
    expect(tool?.inputSchema.properties).toHaveProperty("longitude");
    expect(tool?.inputSchema.properties).toHaveProperty("timezone");
    expect(tool?.inputSchema.properties).toHaveProperty("gender");
    expect(tool?.inputSchema.properties).toHaveProperty("cityName");
    expect(tool?.inputSchema.required).toEqual(
      expect.arrayContaining(["birthDate", "birthTime", "longitude", "timezone", "gender"]),
    );

    await client.close();
    await server.close();
  });

  it("returns structured true-solar JSON for a London DST birth", async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer();
    await server.connect(serverTransport);
    const client = new Client({ name: "vitest-client", version: "1.0.0" });
    await client.connect(clientTransport);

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
    expect(structured.clockTime).toBe("1990-07-14 11:30");
    expect(structured.trueSolarTime).toBe("1990-07-14 10:24");
    expect(structured.offsetMinutes.total).toBeCloseTo(-66.22, 2);
    expect(structured.offsetMinutes.utcOffset).toBe(60);
    expect(structured.offsetMinutes.longitude).toBe(-60.51);
    expect(
      structured.offsetMinutes.longitude + structured.offsetMinutes.equationOfTime,
    ).toBeCloseTo(structured.offsetMinutes.total, 2);
    expect(structured.pillarShiftCheck.hourPillarShifted).toBe(true);
    expect(structured.pillarShiftCheck.dayPillarShifted).toBe(false);
    expect(structured.pillarShiftCheck.clock.hour).toBe("壬午");
    expect(structured.pillarShiftCheck.trueSolar.hour).toBe("辛巳");
    expect(structured.fourPillars.hour).toMatchObject({
      stem: "辛",
      branch: "巳",
      stemElement: "metal",
      branchElement: "fire",
    });
    expect(structured.fiveElements.total).toBe(8);
    expect(structured.attribution).toEqual({
      methodologyUrl: "https://bazibrief.com/methodology",
      fullDossierUrl: "https://bazibrief.com",
    });
    expect(calculationResultSchema.safeParse(structured).success).toBe(true);

    const text = (response.content as Array<{ type: string; text?: string }>)[0]?.text ?? "";
    expect(JSON.parse(text)).toEqual(structured);

    await client.close();
    await server.close();
  });

  it("rejects malformed input through the MCP schema", async () => {
    const parsed = calculateInputSchema.safeParse({
      birthDate: "1990-02-30",
      birthTime: "25:00",
      longitude: 181,
      timezone: "Mars/Olympus",
      gender: "other",
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.length).toBeGreaterThanOrEqual(5);
    expect(SERVER_NAME).toBe("bazi-brief-mcp");
  });
});
