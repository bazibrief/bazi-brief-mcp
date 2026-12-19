import { describe, expect, it } from "vitest";
import { buildFullReportUrl } from "../src/report-url.js";

describe("buildFullReportUrl", () => {
  it("encodes every birth parameter and the MCP source marker", () => {
    const raw = buildFullReportUrl({
      birthDate: "1990-07-14",
      birthTime: "11:30",
      longitude: -0.1276,
      timezone: "Europe/London",
      gender: "female",
      cityName: "London",
    });
    expect(raw).toBe(
      "https://bazibrief.com/?date=1990-07-14&time=11%3A30&tz=Europe%2FLondon&lng=-0.1276&gender=female&city=London&utm_source=mcp",
    );
    const url = new URL(raw);
    expect(url.searchParams.get("time")).toBe("11:30");
    expect(url.searchParams.get("tz")).toBe("Europe/London");
    expect(url.searchParams.get("city")).toBe("London");
    expect(url.searchParams.get("utm_source")).toBe("mcp");
  });

  it("escapes city names and whitespace and omits a blank city", () => {
    const withCity = new URL(
      buildFullReportUrl({
        birthDate: "1992-08-14",
        birthTime: "08:05",
        longitude: 116.4,
        timezone: "Asia/Shanghai",
        gender: "male",
        cityName: "Beijing, CN & area",
      }),
    );
    expect(withCity.searchParams.get("city")).toBe("Beijing, CN & area");
    expect(withCity.toString()).toContain("city=Beijing%2C+CN+%26+area");

    const withoutCity = new URL(
      buildFullReportUrl({
        birthDate: "1992-08-14",
        birthTime: "08:05",
        longitude: 116.4,
        timezone: "Asia/Shanghai",
        gender: "male",
        cityName: "   ",
      }),
    );
    expect(withoutCity.searchParams.has("city")).toBe(false);
  });
});
