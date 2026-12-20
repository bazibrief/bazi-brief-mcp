import { describe, expect, it } from "vitest";
import worker from "../worker/index.js";

const VALID_INPUT = {
  birthDate: "1990-07-14",
  birthTime: "11:30",
  longitude: -0.1276,
  timezone: "Europe/London",
  gender: "female",
  cityName: "London",
};

function postJson(path: string, body: unknown, headers: Record<string, string> = {}) {
  return worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

describe("worker HTTP API", () => {
  it("serves service metadata at the root", async () => {
    const response = await worker.fetch(new Request("https://worker.test/"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, any>;
    expect(body.name).toBe("bazi-brief-mcp");
    expect(body.description).toBe(
      "Our MCP server for traditional Four Pillars of Destiny calculations is open source on GitHub. BaZi Brief's editorial reports and web-based services remain proprietary.",
    );
    expect(body.endpoints).toEqual({
      mcp: "POST /mcp",
      calculate: "POST /api/calculate",
    });
    expect(body.attribution).toEqual({
      methodologyUrl: "https://bazibrief.com/methodology",
      fullDossierUrl: "https://bazibrief.com",
    });
  });

  it("handles CORS preflight for POST /api/calculate", async () => {
    const response = await worker.fetch(
      new Request("https://worker.test/api/calculate", { method: "OPTIONS" }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-methods")).toContain("POST");
    expect(response.headers.get("access-control-allow-headers")).toContain("Content-Type");
  });

  it("returns the corrected chart from POST /api/calculate with CORS", async () => {
    const response = await postJson("/api/calculate", VALID_INPUT);
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("content-type")).toContain("application/json");

    const body = (await response.json()) as Record<string, any>;
    expect(body.trueSolarTime).toBe("1990-07-14 10:24");
    expect(body.pillarShiftCheck.hourPillarShifted).toBe(true);
    expect(body.pillarShiftCheck.clock.hour).toBe("壬午");
    expect(body.pillarShiftCheck.trueSolar.hour).toBe("辛巳");
  });

  it("validates request bodies and reports field issues", async () => {
    const invalid = await postJson("/api/calculate", {
      ...VALID_INPUT,
      birthDate: "1990-02-30",
      timezone: "Not/AZone",
    });
    expect(invalid.status).toBe(400);
    expect(invalid.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await invalid.json()) as { error: string; issues: Array<{ path: string }> };
    expect(body.error).toBe("invalid_request");
    expect(body.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining(["birthDate", "timezone"]),
    );

    const malformed = await worker.fetch(
      new Request("https://worker.test/api/calculate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    expect(malformed.status).toBe(400);
    expect(((await malformed.json()) as { error: string }).error).toBe("invalid_json");

    const wrongMethod = await worker.fetch(
      new Request("https://worker.test/api/calculate", { method: "GET" }),
    );
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.get("allow")).toBe("POST, OPTIONS");
  });

  it("serves the MCP tool over stateless Streamable HTTP", async () => {
    const headers = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    };

    const init = await postJson(
      "/mcp",
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "vitest", version: "1.0.0" },
        },
      },
      headers,
    );
    expect(init.status).toBe(200);
    const initBody = (await init.json()) as Record<string, any>;
    expect(initBody.result.serverInfo.name).toBe("bazi-brief-mcp");

    const list = await postJson(
      "/mcp",
      { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
      headers,
    );
    expect(list.status).toBe(200);
    const listBody = (await list.json()) as Record<string, any>;
    expect(listBody.result.tools.map((tool: { name: string }) => tool.name)).toContain(
      "calculate_bazi_true_solar_time",
    );

    const call = await postJson(
      "/mcp",
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "calculate_bazi_true_solar_time",
          arguments: VALID_INPUT,
        },
      },
      headers,
    );
    expect(call.status).toBe(200);
    const callBody = (await call.json()) as Record<string, any>;
    const structured = callBody.result.structuredContent as Record<string, any>;
    expect(structured.trueSolarTime).toBe("1990-07-14 10:24");
    expect(structured.pillarShiftCheck.hourPillarShifted).toBe(true);
    expect(structured.attribution.fullDossierUrl).toBe("https://bazibrief.com");
    expect(structured.fullReportUrl).toBe(
      "https://bazibrief.com/?date=1990-07-14&time=11%3A30&tz=Europe%2FLondon&lng=-0.1276&gender=female&city=London&utm_source=mcp",
    );
  });
});
