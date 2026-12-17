import { describe, expect, it } from "vitest";
import { calculateTrueSolar } from "../src/engine.js";
import type { Gender } from "../src/types.js";

interface BoundaryCase {
  name: string;
  longitude: number;
  timezone: string;
  birthDate: string;
  birthTime: string;
  gender: Gender;
  expected: string;
}

/**
 * Regression fixture shared with the production BaZi Brief engine: 28 charts
 * from 1900 to 2021 across DST, southern-hemisphere summer, leap days,
 * half-hour offsets, and historical Chinese DST. Expected readings were
 * produced by one engine run, not hand-written astronomy.
 */
const BOUNDARY_CASES: BoundaryCase[] = [
  {"name":"london anchor 2000-01-07 12:00","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-01-07","birthTime":"12:00","gender":"male","expected":"己卯 丁丑 甲子 庚午"},
  {"name":"Li Chun before, London 2000-02-04 12:00","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-02-04","birthTime":"12:00","gender":"male","expected":"己卯 丁丑 壬辰 丙午"},
  {"name":"Li Chun after, London 2000-02-04 14:00","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-02-04","birthTime":"14:00","gender":"male","expected":"庚辰 戊寅 壬辰 丁未"},
  {"name":"23:00 day roll, Tokyo 1999-12-31 23:30","longitude":139.6917,"timezone":"Asia/Tokyo","birthDate":"1999-12-31","birthTime":"23:30","gender":"male","expected":"己卯 丙子 戊午 壬子"},
  {"name":"true-solar pullback before 23:00, London 2000-06-21 23:59","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-06-21","birthTime":"23:59","gender":"male","expected":"庚辰 壬午 庚戌 丁亥"},
  {"name":"December term roll, London 2000-12-21 12:00 male","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-12-21","birthTime":"12:00","gender":"male","expected":"庚辰 戊子 癸丑 戊午"},
  {"name":"December term roll, London 2000-12-21 12:00 female","longitude":-0.1276,"timezone":"Europe/London","birthDate":"2000-12-21","birthTime":"12:00","gender":"female","expected":"庚辰 戊子 癸丑 戊午"},
  {"name":"New York sample 1992-08-14 14:20","longitude":-74.00597,"timezone":"America/New_York","birthDate":"1992-08-14","birthTime":"14:20","gender":"female","expected":"壬申 戊申 壬戌 丁未"},
  {"name":"New York DST spring-forward gap 2021-03-14 02:30","longitude":-74.00597,"timezone":"America/New_York","birthDate":"2021-03-14","birthTime":"02:30","gender":"male","expected":"辛丑 辛卯 辛酉 己丑"},
  {"name":"New York DST fall-back ambiguity 2021-11-07 01:30","longitude":-74.00597,"timezone":"America/New_York","birthDate":"2021-11-07","birthTime":"01:30","gender":"female","expected":"辛丑 己亥 己未 甲子"},
  {"name":"Sydney winter 2000-07-15 09:00","longitude":151.2073,"timezone":"Australia/Sydney","birthDate":"2000-07-15","birthTime":"09:00","gender":"male","expected":"庚辰 癸未 甲戌 戊辰"},
  {"name":"Sydney DST summer 2000-01-15 09:00","longitude":151.2073,"timezone":"Australia/Sydney","birthDate":"2000-01-15","birthTime":"09:00","gender":"female","expected":"己卯 丁丑 壬申 甲辰"},
  {"name":"São Paulo 2000-06-15 08:00","longitude":-46.6361,"timezone":"America/Sao_Paulo","birthDate":"2000-06-15","birthTime":"08:00","gender":"female","expected":"庚辰 壬午 甲辰 戊辰"},
  {"name":"Reykjavík midnight sun 2000-06-21 00:30","longitude":-21.8954,"timezone":"Atlantic/Reykjavik","birthDate":"2000-06-21","birthTime":"00:30","gender":"male","expected":"庚辰 壬午 庚戌 丙子"},
  {"name":"Los Angeles 1975-07-04 10:00","longitude":-118.2437,"timezone":"America/Los_Angeles","birthDate":"1975-07-04","birthTime":"10:00","gender":"male","expected":"乙卯 壬午 辛亥 癸巳"},
  {"name":"Singapore 2000-03-15 18:00","longitude":103.8501,"timezone":"Asia/Singapore","birthDate":"2000-03-15","birthTime":"18:00","gender":"female","expected":"庚辰 己卯 壬申 戊申"},
  {"name":"Honolulu 1960-05-10 08:00","longitude":-157.8583,"timezone":"Pacific/Honolulu","birthDate":"1960-05-10","birthTime":"08:00","gender":"male","expected":"庚子 辛巳 戊戌 丙辰"},
  {"name":"Anchorage 1983-06-15 14:00","longitude":-149.9003,"timezone":"America/Anchorage","birthDate":"1983-06-15","birthTime":"14:00","gender":"female","expected":"癸亥 戊午 甲戌 辛未"},
  {"name":"Paris 1975-03-20 06:00","longitude":2.3488,"timezone":"Europe/Paris","birthDate":"1975-03-20","birthTime":"06:00","gender":"female","expected":"乙卯 己卯 乙丑 己卯"},
  {"name":"Berlin 1945-04-30 22:00","longitude":13.4105,"timezone":"Europe/Berlin","birthDate":"1945-04-30","birthTime":"22:00","gender":"male","expected":"乙酉 庚辰 己巳 甲戌"},
  {"name":"Hong Kong 1997-07-01 00:00","longitude":114.1577,"timezone":"Asia/Hong_Kong","birthDate":"1997-07-01","birthTime":"00:00","gender":"male","expected":"丁丑 丙午 甲辰 甲子"},
  {"name":"Tokyo leap day 2020-02-29 12:00","longitude":139.6917,"timezone":"Asia/Tokyo","birthDate":"2020-02-29","birthTime":"12:00","gender":"female","expected":"庚子 戊寅 壬寅 丙午"},
  {"name":"New York 1900-01-01 12:00","longitude":-74.00597,"timezone":"America/New_York","birthDate":"1900-01-01","birthTime":"12:00","gender":"male","expected":"己亥 丙子 甲戌 庚午"},
  {"name":"Auckland 2000-01-01 00:30","longitude":174.7633,"timezone":"Pacific/Auckland","birthDate":"2000-01-01","birthTime":"00:30","gender":"female","expected":"己卯 丙子 戊午 壬子"},
  {"name":"Denver leap day 2000-02-29 12:00","longitude":-104.9903,"timezone":"America/Denver","birthDate":"2000-02-29","birthTime":"12:00","gender":"male","expected":"庚辰 戊寅 丁巳 丙午"},
  {"name":"Kolkata half-hour offset 2000-01-01 05:45","longitude":88.3639,"timezone":"Asia/Kolkata","birthDate":"2000-01-01","birthTime":"05:45","gender":"female","expected":"己卯 丙子 戊午 乙卯"},
  {"name":"Shanghai 2000-05-01 12:00","longitude":121.4581,"timezone":"Asia/Shanghai","birthDate":"2000-05-01","birthTime":"12:00","gender":"male","expected":"庚辰 庚辰 己未 庚午"},
  {"name":"Beijing historical DST 1988-07-01 12:00","longitude":116.39723,"timezone":"Asia/Shanghai","birthDate":"1988-07-01","birthTime":"12:00","gender":"male","expected":"戊辰 戊午 丁巳 乙巳"},
];

describe("BaZi boundary regression fixture", () => {
  for (const c of BOUNDARY_CASES) {
    it(c.name, () => {
      const result = calculateTrueSolar({
        birthDate: c.birthDate,
        birthTime: c.birthTime,
        longitude: c.longitude,
        timezone: c.timezone,
        gender: c.gender,
      });
      const labels = [
        result.fourPillars.year,
        result.fourPillars.month,
        result.fourPillars.day,
        result.fourPillars.hour,
      ]
        .map((p) => `${p.stem}${p.branch}`)
        .join(" ");
      expect(labels).toBe(c.expected);
    });
  }
});
