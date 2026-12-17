import type { SolarCorrection, SolarLocation } from "./types.js";

const formats = new Map<string, Intl.DateTimeFormat>();

function partsInZone(date: Date, timeZone: string) {
  let fmt = formats.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formats.set(timeZone, fmt);
  }
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

export function isValidIanaTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Historical UTC offset in force at `date` in `timeZone`, including DST. */
export function getUtcOffsetMinutes(date: Date, timeZone: string): number {
  const p = partsInZone(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

export function civilToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const naive = Date.UTC(y, m - 1, d, hh, mm, 0);
  let guess = naive;
  for (let i = 0; i < 4; i += 1) {
    const offset = getUtcOffsetMinutes(new Date(guess), timeZone);
    const next = naive - offset * 60000;
    if (next === guess) return new Date(guess);
    guess = next;
  }
  return new Date(guess);
}

/** NOAA Fourier approximation of the equation of time, in minutes. */
export function equationOfTimeMinutes(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - start) / 86400000;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function offsetLabel(instant: Date, timeZone: string, offsetMinutes: number): string {
  const short =
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
      .formatToParts(instant)
      .find((p) => p.type === "timeZoneName")?.value ?? "UTC";
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  return `${short} UTC${sign}${Math.floor(abs / 60)}:${pad(abs % 60)}`;
}

export function computeTrueSolar(
  location: SolarLocation,
  date: string,
  time: string,
): SolarCorrection {
  const instant = civilToUtc(date, time, location.timezone);
  const utcOffsetMinutes = getUtcOffsetMinutes(instant, location.timezone);
  const eot = equationOfTimeMinutes(instant);
  const longitudeCorrectionMinutes = location.longitude * 4 - utcOffsetMinutes;
  const totalCorrectionMinutes = longitudeCorrectionMinutes + eot;
  const [hh, mm] = time.split(":").map(Number);
  const trueSolarMinutes = hh * 60 + mm + totalCorrectionMinutes;
  const roundedMinutes = Math.round(trueSolarMinutes);
  const dayShift = Math.floor(roundedMinutes / 1440);
  const minuteOfDay = ((roundedMinutes % 1440) + 1440) % 1440;
  const [y, mo, d] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, mo - 1, d + dayShift));
  return {
    utcOffsetMinutes,
    offsetLabel: offsetLabel(instant, location.timezone, utcOffsetMinutes),
    longitudeCorrectionMinutes,
    equationOfTimeMinutes: eot,
    totalCorrectionMinutes,
    trueSolarDate: shifted.toISOString().slice(0, 10),
    trueSolarTime: `${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`,
    trueSolarMinutes,
  };
}
