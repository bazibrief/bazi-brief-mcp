import { ATTRIBUTION } from "./attribution.js";
import { BRANCH_PINYIN, STEM_PINYIN } from "./pinyin.js";
import { buildPillars, clockPillars, hiddenStems, tenGod } from "./pillars.js";
import { buildFullReportUrl } from "./report-url.js";
import {
  BRANCHES,
  STEMS,
  type Branch,
  type CalculateInput,
  type CalculationResult,
  type Element,
  type FiveElements,
  type FourPillars,
  type Pillar,
  type PillarKey,
  type PillarShift,
  type Stem,
  type StemBranch,
} from "./types.js";

const ELEMENTS: Element[] = [
  "wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water",
];

const BRANCH_ELEMENTS: Element[] = [
  "water", "earth", "wood", "wood", "earth", "fire",
  "fire", "earth", "metal", "metal", "earth", "water",
];

const ORDER: readonly PillarKey[] = ["year", "month", "day", "hour"];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function label({ stem, branch }: StemBranch): string {
  return `${stem}${branch}`;
}

function enrichPillar(sb: StemBranch, dayStem: Stem): Pillar {
  const stems = hiddenStems(sb.branch as Branch);
  return {
    stem: sb.stem,
    branch: sb.branch,
    stemPinyin: STEM_PINYIN[sb.stem],
    branchPinyin: BRANCH_PINYIN[sb.branch],
    stemElement: ELEMENTS[STEMS.indexOf(sb.stem)],
    branchElement: BRANCH_ELEMENTS[BRANCHES.indexOf(sb.branch)],
    hiddenStems: stems,
    hiddenStemTenGods: stems.map((stem) => tenGod(dayStem, stem)),
    tenGod: tenGod(dayStem, sb.stem),
  };
}

function countVisibleElements(pillars: FourPillars): FiveElements {
  const counts: FiveElements = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0, total: 0 };
  for (const pillar of [pillars.year, pillars.month, pillars.day, pillars.hour]) {
    counts[pillar.stemElement] += 1;
    counts[pillar.branchElement] += 1;
    counts.total += 2;
  }
  return counts;
}

export function calculateTrueSolar(input: CalculateInput): CalculationResult {
  const location = { longitude: input.longitude, timezone: input.timezone };
  const built = buildPillars({
    date: input.birthDate,
    time: input.birthTime,
    location,
  });
  const clock = clockPillars(input.birthDate, input.birthTime, input.timezone);

  const dayStem = built.day.stem;
  const fourPillars: FourPillars = {
    year: enrichPillar(built.year, dayStem),
    month: enrichPillar(built.month, dayStem),
    day: { ...enrichPillar(built.day, dayStem), tenGod: "日主" },
    hour: enrichPillar(built.hour, dayStem),
  };

  const clockLabels = {
    year: label(clock.year),
    month: label(clock.month),
    day: label(clock.day),
    hour: label(clock.hour),
  };
  const trueSolarLabels = {
    year: label(built.year),
    month: label(built.month),
    day: label(built.day),
    hour: label(built.hour),
  };
  const shifts: PillarShift[] = ORDER.filter(
    (key) => clockLabels[key] !== trueSolarLabels[key],
  ).map((key) => ({
    pillar: key,
    clock: clockLabels[key],
    trueSolar: trueSolarLabels[key],
  }));

  const correction = built.correction;
  return {
    clockTime: `${input.birthDate} ${input.birthTime}`,
    trueSolarTime: `${correction.trueSolarDate} ${correction.trueSolarTime}`,
    offsetMinutes: {
      utcOffset: correction.utcOffsetMinutes,
      utcOffsetLabel: correction.offsetLabel,
      longitude: round2(correction.longitudeCorrectionMinutes),
      equationOfTime: round2(correction.equationOfTimeMinutes),
      total: round2(correction.totalCorrectionMinutes),
    },
    pillarShiftCheck: {
      hourPillarShifted: clockLabels.hour !== trueSolarLabels.hour,
      dayPillarShifted: clockLabels.day !== trueSolarLabels.day,
      clock: clockLabels,
      trueSolar: trueSolarLabels,
      shifts,
    },
    fourPillars,
    fiveElements: countVisibleElements(fourPillars),
    dayMaster: {
      stem: dayStem,
      element: ELEMENTS[STEMS.indexOf(dayStem)],
      yinYang: STEMS.indexOf(dayStem) % 2 === 0 ? "yang" : "yin",
    },
    input: {
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      longitude: input.longitude,
      timezone: input.timezone,
      gender: input.gender,
      cityName: input.cityName?.trim() || null,
    },
    fullReportUrl: buildFullReportUrl(input),
    attribution: { ...ATTRIBUTION },
  };
}
