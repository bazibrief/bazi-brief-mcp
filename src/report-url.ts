import type { CalculateInput } from "./types.js";

export const SITE_ORIGIN = "https://bazibrief.com";

/**
 * Prefilled chart link for the web app. It carries the exact birth inputs so
 * the site can open the same chart without re-typing, plus a source marker so
 * MCP-driven checkouts can be told apart later.
 */
export function buildFullReportUrl(input: CalculateInput): string {
  const params = new URLSearchParams();
  params.set("date", input.birthDate);
  params.set("time", input.birthTime);
  params.set("tz", input.timezone);
  params.set("lng", String(input.longitude));
  params.set("gender", input.gender);
  const city = input.cityName?.trim();
  if (city) params.set("city", city);
  params.set("utm_source", "mcp");
  return `${SITE_ORIGIN}/?${params.toString()}`;
}
