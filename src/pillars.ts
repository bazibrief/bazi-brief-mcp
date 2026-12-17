import { solarMonthAt } from "./solar.js";
import { civilToUtc, computeTrueSolar } from "./time.js";
import {
  BRANCHES,
  STEMS,
  TEN_GODS,
  type Branch,
  type Element,
  type PillarKey,
  type SolarCorrection,
  type SolarLocation,
  type Stem,
  type StemBranch,
  type TenGod,
} from "./types.js";

export { solarMonthAt };

const ELEMENTS: Element[] = [
  "wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water",
];

const HIDDEN: number[][] = [
  [9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4],
  [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0],
];

const mod = (n: number, m: number) => ((n % m) + m) % m;

const GENERATES: Record<Element, Element> = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood",
};

const CONTROLS: Record<Element, Element> = {
  wood: "earth",
  earth: "water",
  water: "fire",
  fire: "metal",
  metal: "wood",
};

/** Cycle index of a BaZi year: 1984 甲子, 1999 己卯, 2000 庚辰. */
export function yearPillar(baziYear: number): StemBranch {
  return {
    stem: STEMS[mod(baziYear - 4, 10)],
    branch: BRANCHES[mod(baziYear - 4, 12)],
  };
}

/** 五虎遁: month 0 (寅) of a 甲/己 year is 丙寅. */
export function monthPillar(yearStem: Stem, monthOrder: number): StemBranch {
  const y = STEMS.indexOf(yearStem);
  return {
    stem: STEMS[mod(y * 2 + 2 + monthOrder, 10)],
    branch: BRANCHES[mod(2 + monthOrder, 12)],
  };
}

/**
 * Day pillar for a true-solar date. At or past 23:00 the reading belongs to the
 * next day's 子 hour, so the day rolls forward.
 */
export function dayPillar(trueSolarDate: string, trueSolarMinutes = 12 * 60): StemBranch {
  const [y, m, d] = trueSolarDate.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + (trueSolarMinutes >= 23 * 60 ? 1 : 0)));
  const days = Math.floor((shifted.getTime() - Date.UTC(2000, 0, 7)) / 86400000);
  const idx = mod(days, 60);
  return { stem: STEMS[idx % 10], branch: BRANCHES[idx % 12] };
}

/**
 * 五鼠遁: the 子 hour of a 甲/己 day is 甲子. 子 covers 23:00-00:59.
 */
export function hourPillar(dayStem: Stem, trueSolarMinutes: number): StemBranch {
  const branchIndex = mod(Math.floor((trueSolarMinutes + 60) / 120), 12);
  const stemIndex = mod(STEMS.indexOf(dayStem) * 2 + branchIndex, 10);
  return { stem: STEMS[stemIndex], branch: BRANCHES[branchIndex] };
}

export function tenGod(dayStem: Stem, target: Stem): TenGod {
  const dm = STEMS.indexOf(dayStem);
  const t = STEMS.indexOf(target);
  const dmEl = ELEMENTS[dm];
  const tEl = ELEMENTS[t];
  const samePolarity = dm % 2 === t % 2;
  if (dmEl === tEl) return samePolarity ? TEN_GODS[0] : TEN_GODS[1];
  if (GENERATES[dmEl] === tEl) return samePolarity ? TEN_GODS[2] : TEN_GODS[3];
  if (CONTROLS[dmEl] === tEl) return samePolarity ? TEN_GODS[4] : TEN_GODS[5];
  if (CONTROLS[tEl] === dmEl) return samePolarity ? TEN_GODS[6] : TEN_GODS[7];
  return samePolarity ? TEN_GODS[8] : TEN_GODS[9];
}

export function hiddenStems(branch: Branch): Stem[] {
  return HIDDEN[BRANCHES.indexOf(branch)].map((i) => STEMS[i]);
}

/** Rounded true-solar clock minute of day, read from the already-shifted date. */
function trueSolarMinuteOfDay(correction: SolarCorrection): number {
  const [hh, mm] = correction.trueSolarTime.split(":").map(Number);
  return hh * 60 + mm;
}

/**
 * Pillars a chart would show if the civil clock were taken as true solar time:
 * no longitude, DST, or equation-of-time correction.
 */
export function clockPillars(
  date: string,
  time: string,
  timezone: string,
): Record<PillarKey, StemBranch> {
  const instant = civilToUtc(date, time, timezone);
  const { baziYear, monthOrder } = solarMonthAt(instant);
  const year = yearPillar(baziYear);
  const month = monthPillar(year.stem, monthOrder);
  const [hh, mm] = time.split(":").map(Number);
  const minutes = hh * 60 + mm;
  const day = dayPillar(date, minutes);
  const hour = hourPillar(day.stem, minutes);
  return { year, month, day, hour };
}

export function buildPillars(input: {
  date: string;
  time: string;
  location: SolarLocation;
}) {
  const correction = computeTrueSolar(input.location, input.date, input.time);
  const instant = civilToUtc(input.date, input.time, input.location.timezone);
  const { baziYear, monthOrder } = solarMonthAt(instant);
  const year = yearPillar(baziYear);
  const month = monthPillar(year.stem, monthOrder);
  const minutes = trueSolarMinuteOfDay(correction);
  const day = dayPillar(correction.trueSolarDate, minutes);
  const hour = hourPillar(day.stem, minutes);
  return { correction, baziYear, monthOrder, year, month, day, hour };
}
