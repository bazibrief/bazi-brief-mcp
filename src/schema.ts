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
  .refine((value) => value >= "1900-01-01" && value <= "2100-12-31", "date_out_of_range")
  .describe(
    "Birth date in YYYY-MM-DD format; must be a real calendar date from 1900-01-01 through 2100-12-31.",
  );

export const birthTimeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "invalid_clock_time")
  .refine(isClockTime, "invalid_clock_time")
  .describe("Civil birth time at the birth place in 24-hour HH:mm format, from 00:00 to 23:59.");

export const longitudeSchema = z
  .number()
  .finite()
  .min(-180)
  .max(180)
  .describe(
    "Birth-place longitude in decimal degrees from -180 to 180; east is positive and west is negative.",
  );
export const timezoneSchema = z
  .string()
  .min(1)
  .max(80)
  .refine(isValidIanaTimeZone, "invalid_iana_timezone")
  .describe(
    "IANA time zone name for the birth place, such as Europe/London or Asia/Shanghai.",
  );
export const genderSchema = z
  .enum(["male", "female"])
  .describe(
    "Gender, male or female. Currently only echoed in the result and added to the prefilled bazibrief.com report URL; no luck cycles are calculated.",
  );

export const calculateInputShape = {
  birthDate: birthDateSchema,
  birthTime: birthTimeSchema,
  longitude: longitudeSchema,
  timezone: timezoneSchema,
  gender: genderSchema,
  cityName: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional()
    .describe(
      "Optional display label for the birth city, trimmed to 1-120 characters; echoed in the result and added to the prefilled report URL when provided.",
    ),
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
  fullReportUrl: z.string(),
  attribution: z.object({
    methodologyUrl: z.string(),
    fullDossierUrl: z.string(),
  }),
});
