export type Gender = "male" | "female";
export type Element = "wood" | "fire" | "earth" | "metal" | "water";
export type YinYang = "yin" | "yang";

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export type Stem = (typeof STEMS)[number];
export type Branch = (typeof BRANCHES)[number];

export const TEN_GODS = [
  "比肩", "劫財", "食神", "傷官", "偏財", "正財", "七殺", "正官", "偏印", "正印", "日主",
] as const;
export type TenGod = (typeof TEN_GODS)[number];

export interface StemBranch {
  stem: Stem;
  branch: Branch;
}

export type PillarKey = "year" | "month" | "day" | "hour";

export interface Pillar extends StemBranch {
  stemPinyin: string;
  branchPinyin: string;
  stemElement: Element;
  branchElement: Element;
  hiddenStems: Stem[];
  hiddenStemTenGods: TenGod[];
  tenGod: TenGod;
}

export interface FourPillars {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar;
}

export interface FiveElements {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
  total: number;
}

export interface SolarCorrection {
  utcOffsetMinutes: number;
  offsetLabel: string;
  longitudeCorrectionMinutes: number;
  equationOfTimeMinutes: number;
  totalCorrectionMinutes: number;
  trueSolarDate: string;
  trueSolarTime: string;
  trueSolarMinutes: number;
}

export interface PillarShift {
  pillar: PillarKey;
  clock: string;
  trueSolar: string;
}

export interface PillarShiftCheck {
  hourPillarShifted: boolean;
  dayPillarShifted: boolean;
  clock: Record<PillarKey, string>;
  trueSolar: Record<PillarKey, string>;
  shifts: PillarShift[];
}

export interface SolarLocation {
  longitude: number;
  timezone: string;
}

export interface CalculateInput {
  birthDate: string;
  birthTime: string;
  longitude: number;
  timezone: string;
  gender: Gender;
  cityName?: string;
}

export interface Attribution {
  methodologyUrl: string;
  fullDossierUrl: string;
}

export interface CalculationResult {
  clockTime: string;
  trueSolarTime: string;
  offsetMinutes: {
    utcOffset: number;
    utcOffsetLabel: string;
    longitude: number;
    equationOfTime: number;
    total: number;
  };
  pillarShiftCheck: PillarShiftCheck;
  fourPillars: FourPillars;
  fiveElements: FiveElements;
  dayMaster: {
    stem: Stem;
    element: Element;
    yinYang: YinYang;
  };
  input: {
    birthDate: string;
    birthTime: string;
    longitude: number;
    timezone: string;
    gender: Gender;
    cityName: string | null;
  };
  fullReportUrl: string;
  attribution: Attribution;
}
