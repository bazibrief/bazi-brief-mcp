import { describe, expect, it } from "vitest";
import { ATTRIBUTION } from "../src/attribution.js";
import { calculateTrueSolar } from "../src/engine.js";
import { dayPillar, hourPillar } from "../src/pillars.js";
import { solarMonthAt, solarTermInstant } from "../src/solar.js";

const LONDON = { longitude: -0.1276, timezone: "Europe/London" };

describe("true solar correction", () => {
  it("corrects a London winter civil time by longitude and equation of time", () => {
    const result = calculateTrueSolar({
      birthDate: "2000-01-07",
      birthTime: "12:00",
      ...LONDON,
      gender: "male",
      cityName: "London",
    });

    expect(result.clockTime).toBe("2000-01-07 12:00");
    expect(result.trueSolarTime).toBe("2000-01-07 11:54");
    expect(result.offsetMinutes.utcOffset).toBe(0);
    expect(result.offsetMinutes.longitude).toBe(-0.51);
    expect(result.offsetMinutes.equationOfTime).toBeCloseTo(-5.72, 2);
    expect(result.offsetMinutes.total).toBeCloseTo(-6.23, 2);
    expect(
      result.offsetMinutes.longitude + result.offsetMinutes.equationOfTime,
    ).toBeCloseTo(result.offsetMinutes.total, 2);

    const labels = [
      result.fourPillars.year,
      result.fourPillars.month,
      result.fourPillars.day,
      result.fourPillars.hour,
    ].map((p) => `${p.stem}${p.branch}`);
    expect(labels).toEqual(["己卯", "丁丑", "甲子", "庚午"]);
    expect(result.pillarShiftCheck.hourPillarShifted).toBe(false);
    expect(result.pillarShiftCheck.dayPillarShifted).toBe(false);
    expect(result.pillarShiftCheck.shifts).toEqual([]);
    expect(result.input.cityName).toBe("London");
  });

  it("flips the Hour Pillar across the hour branch boundary under London DST", () => {
    // 1990-07-14 is British Summer Time (UTC+1). Civil 11:30 becomes
    // 10:24 true solar time, pulling 午 (11:00-12:59) back into 巳 (09:00-10:59).
    const result = calculateTrueSolar({
      birthDate: "1990-07-14",
      birthTime: "11:30",
      ...LONDON,
      gender: "female",
    });

    expect(result.trueSolarTime).toBe("1990-07-14 10:24");
    expect(result.offsetMinutes.utcOffset).toBe(60);
    expect(result.offsetMinutes.longitude).toBe(-60.51);
    expect(result.offsetMinutes.equationOfTime).toBeCloseTo(-5.71, 2);
    expect(result.offsetMinutes.total).toBeCloseTo(-66.22, 2);
    expect(result.offsetMinutes.longitude + result.offsetMinutes.equationOfTime).toBeCloseTo(
      result.offsetMinutes.total,
      2,
    );

    expect(result.pillarShiftCheck.clock.year).toBe("庚午");
    expect(result.pillarShiftCheck.clock.month).toBe("癸未");
    expect(result.pillarShiftCheck.clock.day).toBe("庚辰");
    expect(result.pillarShiftCheck.clock.hour).toBe("壬午");
    expect(result.pillarShiftCheck.trueSolar.year).toBe("庚午");
    expect(result.pillarShiftCheck.trueSolar.month).toBe("癸未");
    expect(result.pillarShiftCheck.trueSolar.day).toBe("庚辰");
    expect(result.pillarShiftCheck.trueSolar.hour).toBe("辛巳");

    expect(result.pillarShiftCheck.hourPillarShifted).toBe(true);
    expect(result.pillarShiftCheck.dayPillarShifted).toBe(false);
    expect(result.pillarShiftCheck.shifts).toEqual([
      { pillar: "hour", clock: "壬午", trueSolar: "辛巳" },
    ]);
  });

  it("uses the historical offset for a 1988 Beijing summer birth", () => {
    const result = calculateTrueSolar({
      birthDate: "1988-07-01",
      birthTime: "12:00",
      longitude: 116.39723,
      timezone: "Asia/Shanghai",
      gender: "male",
    });

    // China observed DST in 1988: UTC+9, not the modern UTC+8.
    expect(result.offsetMinutes.utcOffset).toBe(540);
    expect(result.pillarShiftCheck.trueSolar.year).toBe("戊辰");
    expect(result.pillarShiftCheck.trueSolar.month).toBe("戊午");
    expect(result.pillarShiftCheck.trueSolar.day).toBe("丁巳");
    expect(result.pillarShiftCheck.trueSolar.hour).toBe("乙巳");
  });

  it("reports longitude correction relative to the zone meridian for Mudanjiang", () => {
    const result = calculateTrueSolar({
      birthDate: "1984-04-08",
      birthTime: "12:00",
      longitude: 129.62594,
      timezone: "Asia/Shanghai",
      gender: "male",
      cityName: "Mudanjiang",
    });

    expect(result.offsetMinutes.utcOffset).toBe(480);
    expect(result.offsetMinutes.longitude).toBe(38.5);
    expect(result.offsetMinutes.equationOfTime).toBeCloseTo(-1.87, 2);
    expect(result.offsetMinutes.total).toBeCloseTo(36.63, 2);
    expect(
      result.offsetMinutes.longitude + result.offsetMinutes.equationOfTime,
    ).toBeCloseTo(result.offsetMinutes.total, 2);
    expect(result.offsetMinutes.equationOfTime).toBeCloseTo(-1.9, 1);
    expect(result.offsetMinutes.total).toBeCloseTo(36.6, 1);
  });
});

describe("23:00 late-Zi day boundary", () => {
  it("keeps the same day at 22:59 and rolls to the next day at 23:01", () => {
    const noon = dayPillar("2000-01-07", 12 * 60);
    expect(dayPillar("2000-01-07", 22 * 60 + 59)).toEqual(noon);
    expect(dayPillar("2000-01-07", 22 * 60 + 59)).toEqual({ stem: "甲", branch: "子" });
    expect(dayPillar("2000-01-07", 23 * 60 + 1)).toEqual(dayPillar("2000-01-08", 12 * 60));
    expect(dayPillar("2000-01-07", 23 * 60 + 1)).toEqual({ stem: "乙", branch: "丑" });
  });

  it("uses the 子 branch from 23:00 and the rolled day stem for the Five Rats rule", () => {
    expect(hourPillar("甲", 22 * 60 + 59)).toEqual({ stem: "乙", branch: "亥" });
    expect(hourPillar("甲", 23 * 60)).toEqual({ stem: "甲", branch: "子" });
    expect(hourPillar("乙", 23 * 60)).toEqual({ stem: "丙", branch: "子" });
  });

  it("rounds true solar time to 00:00 next day without double-shifting the day", () => {
    const result = calculateTrueSolar({
      birthDate: "2000-12-21",
      birthTime: "23:59",
      ...LONDON,
      gender: "female",
    });

    expect(result.trueSolarTime).toBe("2000-12-22 00:00");
    expect(result.pillarShiftCheck.trueSolar.day).toBe("甲寅");
    expect(result.pillarShiftCheck.trueSolar.hour).toBe("甲子");
    expect(result.pillarShiftCheck.clock.day).toBe("甲寅");
    expect(result.pillarShiftCheck.dayPillarShifted).toBe(false);
  });

  it("rolls the day when Tokyo true solar time crosses midnight", () => {
    const result = calculateTrueSolar({
      birthDate: "1999-12-31",
      birthTime: "23:30",
      longitude: 139.6917,
      timezone: "Asia/Tokyo",
      gender: "male",
    });

    expect(result.trueSolarTime).toBe("1999-12-31 23:46");
    expect(result.pillarShiftCheck.trueSolar.year).toBe("己卯");
    expect(result.pillarShiftCheck.trueSolar.month).toBe("丙子");
    expect(result.pillarShiftCheck.trueSolar.day).toBe("戊午");
    expect(result.pillarShiftCheck.trueSolar.hour).toBe("壬子");

    const acrossMidnight = calculateTrueSolar({
      birthDate: "2000-01-07",
      birthTime: "23:59",
      longitude: 139.6917,
      timezone: "Asia/Tokyo",
      gender: "male",
    });
    expect(acrossMidnight.trueSolarTime).toBe("2000-01-08 00:12");
    expect(acrossMidnight.pillarShiftCheck.trueSolar.day).toBe(
      calculateTrueSolar({
        birthDate: "2000-01-08",
        birthTime: "12:00",
        longitude: 139.6917,
        timezone: "Asia/Tokyo",
        gender: "male",
      }).pillarShiftCheck.trueSolar.day,
    );
  });
});

describe("solar term boundary", () => {
  it("changes year and month at the Li Chun instant, not at 1 January", () => {
    const before = new Date("2000-02-04T12:00:00Z");
    const after = new Date("2000-02-04T13:00:00Z");

    expect(solarMonthAt(before)).toEqual({ baziYear: 1999, monthOrder: 11 });
    expect(solarMonthAt(after)).toEqual({ baziYear: 2000, monthOrder: 0 });

    const liChun = solarTermInstant(2000, 315);
    expect(liChun.getTime()).toBeGreaterThan(before.getTime());
    expect(liChun.getTime()).toBeLessThanOrEqual(after.getTime());
  });

  it("keeps the year at 1 January before Li Chun", () => {
    expect(solarMonthAt(new Date("2000-01-07T12:00:00Z"))).toEqual({
      baziYear: 1999,
      monthOrder: 11,
    });
  });

  it("changes the year and month pillars across Li Chun for London births", () => {
    const before = calculateTrueSolar({
      birthDate: "2000-02-04",
      birthTime: "12:00",
      ...LONDON,
      gender: "male",
    });
    const after = calculateTrueSolar({
      birthDate: "2000-02-04",
      birthTime: "14:00",
      ...LONDON,
      gender: "male",
    });

    expect(before.pillarShiftCheck.trueSolar.year).toBe("己卯");
    expect(before.pillarShiftCheck.trueSolar.month).toBe("丁丑");
    expect(after.pillarShiftCheck.trueSolar.year).toBe("庚辰");
    expect(after.pillarShiftCheck.trueSolar.month).toBe("戊寅");
  });
});

describe("structured response facts", () => {
  it("reports visible five-element counts, hidden stems, ten gods, and attribution", () => {
    const result = calculateTrueSolar({
      birthDate: "2000-01-07",
      birthTime: "12:00",
      ...LONDON,
      gender: "male",
      cityName: "  London  ",
    });

    expect(result.fiveElements).toEqual({
      wood: 2,
      fire: 2,
      earth: 2,
      metal: 1,
      water: 1,
      total: 8,
    });
    expect(result.dayMaster).toEqual({ stem: "甲", element: "wood", yinYang: "yang" });
    expect(result.fourPillars.day.hiddenStems).toEqual(["癸"]);
    expect(result.fourPillars.day.hiddenStemTenGods).toEqual(["正印"]);
    expect(result.fourPillars.day.tenGod).toBe("比肩");
    expect(result.fourPillars.year.tenGod).toBe("正財");
    expect(result.fourPillars.day.stemPinyin).toBe("jiǎ");
    expect(result.fourPillars.day.branchPinyin).toBe("zǐ");
    expect(result.input.cityName).toBe("London");

    expect(result.attribution).toEqual({
      methodologyUrl: "https://bazibrief.com/methodology",
      fullDossierUrl: "https://bazibrief.com",
    });
    expect(ATTRIBUTION).toEqual(result.attribution);
    expect(result.full_report_url).toContain("utm_source=mcp");
  });
});
