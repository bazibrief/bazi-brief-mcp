import { SearchSunLongitude, SunPosition } from "astronomy-engine";

/**
 * Apparent geocentric ecliptic longitude of the Sun, in degrees [0, 360).
 */
export function sunLongitude(instant: Date): number {
  return SunPosition(instant).elon;
}

/** Instant the Sun reaches `longitude` during (or just after) `civilYear`. */
export function solarTermInstant(civilYear: number, longitude: number): Date {
  const start = new Date(Date.UTC(civilYear, 0, 1));
  const found = SearchSunLongitude(longitude, start, 370);
  if (!found) throw new Error(`solar term ${longitude} not found for ${civilYear}`);
  return new Date(found.date);
}

const liChunByYear = new Map<number, number>();

/** Li Chun (Sun at 315 degrees) for a civil year; the BaZi year boundary. */
export function liChunInstant(civilYear: number): Date {
  const cached = liChunByYear.get(civilYear);
  if (cached !== undefined) return new Date(cached);
  const instant = solarTermInstant(civilYear, 315);
  liChunByYear.set(civilYear, instant.getTime());
  return instant;
}

/**
 * BaZi year and solar month for an instant. Month 0 (寅) opens at Li Chun and
 * each following 30 degrees of solar longitude opens the next month, so 11 is
 * the 丑 month that closes the previous BaZi year.
 */
export function solarMonthAt(instant: Date): { baziYear: number; monthOrder: number } {
  const civilYear = instant.getUTCFullYear();
  const liChun = liChunInstant(civilYear);
  const afterLiChun = instant.getTime() >= liChun.getTime();
  const baziYear = afterLiChun ? civilYear : civilYear - 1;
  const lon = sunLongitude(instant);
  const order = Math.floor(((((lon - 315) % 360) + 360) % 360) / 30);
  // Within the search tolerance an instant can sit a hair before 315 while
  // already counting as post-Li-Chun; that hair is month 0, not month 11.
  const monthOrder = afterLiChun && order === 11 ? 0 : order;
  return { baziYear, monthOrder };
}
