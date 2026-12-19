import { z } from "zod";
import { isValidIanaTimeZone } from "./time.js";
import { BRANCHES, STEMS, TEN_GODS } from "./types.js";

function isCalendarDate(value: string): boolean {
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isClockTime(value: string): boolean {
  const [hh, mm] = value.split(":").map(Number);
  return hh >= 0 && hh < 24 && mm >= 0 && mm < 60;
}

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "invalid_calendar_date")
  .refine(isCalendarDate, "invalid_calendar_date")
  .refine((value) => value >= "1900-01-01" && value <= "2100-12-31", "date_out_of_range");

export const birthTimeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "invalid_clock_time")
  .refine(isClockTime, "invalid_clock_time");

export const longitudeSchema = z.number().finite().min(-180).max(180);
export const timezoneSchema = z
  .string()
  .min(1)
  .max(80)
  .refine(isValidIanaTimeZone, "invalid_iana_timezone");
export const genderSchema = z.enum(["male", "female"]);

export const calculateInputShape = {
  birthDate: birthDateSchema,
  birthTime: birthTimeSchema,
  longitude: longitudeSchema,
  timezone: timezoneSchema,
  gender: genderSchema,
  cityName: z.string().trim().min(1).max(120).optional(),
};

export const calculateInputSchema = z.strictObject(calculateInputShape);

const stemSchema = z.enum(STEMS);
const branchSchema = z.enum(BRANCHES);
const elementSchema = z.enum(["wood", "fire", "earth", "metal", "water"]);
const tenGodSchema = z.enum(TEN_GODS);

const pillarSchema = z.object({
  stem: stemSchema,
  branch: branchSchema,
  stemPinyin: z.string(),
  branchPinyin: z.string(),
  stemElement: elementSchema,
  branchElement: elementSchema,
  hiddenStems: z.array(stemSchema),
  hiddenStemTenGods: z.array(tenGodSchema),
  tenGod: tenGodSchema,
});

const pillarLabelsSchema = z.object({
  year: z.string(),
  month: z.string(),
  day: z.string(),
  hour: z.string(),
});

export const calculationResultSchema = z.object({
  clockTime: z.string(),
  trueSolarTime: z.string(),
  offsetMinutes: z.object({
    utcOffset: z.number(),
    utcOffsetLabel: z.string(),
    longitude: z.number(),
    equationOfTime: z.number(),
    total: z.number(),
  }),
  pillarShiftCheck: z.object({
    hourPillarShifted: z.boolean(),
    dayPillarShifted: z.boolean(),
    clock: pillarLabelsSchema,
    trueSolar: pillarLabelsSchema,
    shifts: z.array(
      z.object({
        pillar: z.enum(["year", "month", "day", "hour"]),
        clock: z.string(),
        trueSolar: z.string(),
      }),
    ),
  }),
  fourPillars: z.object({
    year: pillarSchema,
    month: pillarSchema,
    day: pillarSchema,
    hour: pillarSchema,
  }),
  fiveElements: z.object({
    wood: z.number(),
    fire: z.number(),
    earth: z.number(),
    metal: z.number(),
    water: z.number(),
    total: z.number(),
  }),
  dayMaster: z.object({
    stem: stemSchema,
    element: elementSchema,
    yinYang: z.enum(["yin", "yang"]),
  }),
  input: z.object({
    birthDate: z.string(),
    birthTime: z.string(),
    longitude: z.number(),
    timezone: z.string(),
    gender: z.enum(["male", "female"]),
    cityName: z.string().nullable(),
  }),
  full_report_url: z.string(),
  attribution: z.object({
    methodologyUrl: z.string(),
    fullDossierUrl: z.string(),
  }),
});
