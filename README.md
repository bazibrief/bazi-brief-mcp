English | [繁體中文](./README.zh-Hant.md)

# bazi-brief-mcp
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bazibrief-bazi-brief-mcp-8de5fa63/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bazibrief-bazi-brief-mcp-8de5fa63)


Our MCP server for traditional Four Pillars of Destiny calculations is open source on GitHub. BaZi Brief's editorial reports and web-based services remain proprietary.

This TypeScript server applies longitude correction, the equation of time, historical daylight saving time, and exact solar-term boundaries before assigning the pillars, and returns the uncalibrated clock chart beside the corrected one.

## Why ordinary BaZi tools flip the Hour Pillar

Most calculators take the civil clock time as if it were local solar time. At longitude 0° but in UTC+1, that is a full hour early; at 0.1276°W in London the longitude term alone is about -0.51 minutes, and the equation of time moves another -5.7 minutes in January. Those few minutes are enough to push 11:30 back into the previous two-hour branch, or 23:59 past the 23:00 late-Zi day boundary. Historical DST makes the error larger: London in July 1990 ran at UTC+1, and Beijing in July 1988 ran at UTC+9. A chart built from the wall clock flips the Hour Pillar or even the Day Pillar.

This server does the correction deterministically from the supplied longitude and IANA time zone, using the same engine as the free online chart at [BaZi Brief](https://bazibrief.com).

**Scope:** this MCP server returns natal Four Pillars and true solar time calculation facts only. It does not calculate luck cycles (大运), start-of-luck age (起运岁数), or a 2027 annual interpretation.

## What it calculates

- Civil-to-UTC resolution with the historical IANA offset, including DST and non-hour offsets.
- True solar time: longitude correction = (longitude × 4 minutes/degree) − UTC offset, measured from the central meridian of the clock's time zone using the actual UTC offset on that day (including DST); true solar time = civil time + longitude correction + equation of time (NOAA Fourier approximation).
- BaZi year and month from the Sun's apparent geocentric ecliptic longitude; the year changes at Li Chun (315°), and each following 30° opens the next month.
- Four Pillars with 五虎遁 month stems, 五鼠遁 hour stems, day pillars from the 2000-01-07 甲子 anchor, and the late-Zi rule that rolls the day forward at 23:00 true solar time.
- `pillarShiftCheck`: clock pillars versus true-solar pillars, with `hourPillarShifted`, `dayPillarShifted`, and the changed pillars.
- Visible five-element counts across the eight stem and branch characters (hidden stems are returned separately and do not enter the visible count).
- Hidden stems, ten gods, pinyin for stems and branches, and day-master element/polarity.
- Deterministic output with no LLM calls and no network access at calculation time.

## Tool contract

Tool name: `calculate_bazi_true_solar_time`

| Input | Type | Required | Notes |
| --- | --- | --- | --- |
| `birthDate` | string | yes | `YYYY-MM-DD`, valid calendar date, 1900-01-01 to 2100-12-31 |
| `birthTime` | string | yes | `HH:mm`, 24-hour clock, 00:00 to 23:59 |
| `longitude` | number | yes | Decimal degrees, -180 to 180, east positive |
| `timezone` | string | yes | IANA time zone, for example `Europe/London` |
| `gender` | string | yes | `male` or `female`; currently echoed and used only for the prefilled report link |
| `cityName` | string | no | Optional display label (1–120 characters), echoed and added to the prefilled report link when supplied |

The result is returned both as a JSON text block and as MCP `structuredContent` with a declared output schema. It includes `fullReportUrl`, which opens the same chart pre-filled on bazibrief.com with `utm_source=mcp`; the complete six-chapter core editorial brief and PDF can be unlocked there without re-entering birth details.

## Local stdio mode

Requires Node.js 20 or later.

Claude Desktop (`claude_desktop_config.json`) and Cursor (`mcp.json`):

```json
{
  "mcpServers": {
    "bazi-brief-mcp": {
      "command": "npx",
      "args": ["-y", "bazi-brief-mcp"]
    }
  }
}
```

Claude Code:

```bash
claude mcp add bazi-brief-mcp -- npx -y bazi-brief-mcp
```

Or add a project-scoped `.mcp.json`:

```json
{
  "mcpServers": {
    "bazi-brief-mcp": {
      "command": "npx",
      "args": ["-y", "bazi-brief-mcp"]
    }
  }
}
```

The package exposes the `bazi-brief-mcp` binary and speaks MCP over stdio. No API key is needed.

### Example call

```json
{
  "name": "calculate_bazi_true_solar_time",
  "arguments": {
    "birthDate": "1990-07-14",
    "birthTime": "11:30",
    "longitude": -0.1276,
    "timezone": "Europe/London",
    "gender": "female",
    "cityName": "London"
  }
}
```

London is on British Summer Time (UTC+1) on 1990-07-14. The true solar time is 10:24, so the Hour Pillar moves from 壬午 to 辛巳 while the Day Pillar stays 庚辰.

### Example response

```json
{
  "clockTime": "1990-07-14 11:30",
  "trueSolarTime": "1990-07-14 10:24",
  "fullReportUrl": "https://bazibrief.com/?date=1990-07-14&time=11%3A30&tz=Europe%2FLondon&lng=-0.1276&gender=female&city=London&utm_source=mcp",
  "offsetMinutes": {
    "utcOffset": 60,
    "utcOffsetLabel": "GMT+1 UTC+1:00",
    "longitude": -60.51,
    "equationOfTime": -5.71,
    "total": -66.22
  },
  "pillarShiftCheck": {
    "hourPillarShifted": true,
    "dayPillarShifted": false,
    "clock": {
      "year": "庚午",
      "month": "癸未",
      "day": "庚辰",
      "hour": "壬午"
    },
    "trueSolar": {
      "year": "庚午",
      "month": "癸未",
      "day": "庚辰",
      "hour": "辛巳"
    },
    "shifts": [
      {
        "pillar": "hour",
        "clock": "壬午",
        "trueSolar": "辛巳"
      }
    ]
  },
  "fourPillars": {
    "year": {
      "stem": "庚",
      "branch": "午",
      "stemPinyin": "gēng",
      "branchPinyin": "wǔ",
      "stemElement": "metal",
      "branchElement": "fire",
      "hiddenStems": ["丁", "己"],
      "hiddenStemTenGods": ["正官", "正印"],
      "tenGod": "比肩"
    },
    "month": {
      "stem": "癸",
      "branch": "未",
      "stemPinyin": "guǐ",
      "branchPinyin": "wèi",
      "stemElement": "water",
      "branchElement": "earth",
      "hiddenStems": ["己", "丁", "乙"],
      "hiddenStemTenGods": ["正印", "正官", "正財"],
      "tenGod": "傷官"
    },
    "day": {
      "stem": "庚",
      "branch": "辰",
      "stemPinyin": "gēng",
      "branchPinyin": "chén",
      "stemElement": "metal",
      "branchElement": "earth",
      "hiddenStems": ["戊", "乙", "癸"],
      "hiddenStemTenGods": ["偏印", "正財", "傷官"],
      "tenGod": "日主"
    },
    "hour": {
      "stem": "辛",
      "branch": "巳",
      "stemPinyin": "xīn",
      "branchPinyin": "sì",
      "stemElement": "metal",
      "branchElement": "fire",
      "hiddenStems": ["丙", "庚", "戊"],
      "hiddenStemTenGods": ["七殺", "比肩", "偏印"],
      "tenGod": "劫財"
    }
  },
  "fiveElements": {
    "wood": 0,
    "fire": 2,
    "earth": 2,
    "metal": 3,
    "water": 1,
    "total": 8
  },
  "dayMaster": {
    "stem": "庚",
    "element": "metal",
    "yinYang": "yang"
  },
  "input": {
    "birthDate": "1990-07-14",
    "birthTime": "11:30",
    "longitude": -0.1276,
    "timezone": "Europe/London",
    "gender": "female",
    "cityName": "London"
  },
  "attribution": {
    "methodologyUrl": "https://bazibrief.com/methodology",
    "fullDossierUrl": "https://bazibrief.com"
  }
}
```

## Remote HTTP mode (Cloudflare Workers)

The `worker/` directory contains a stateless Cloudflare Worker entry that reuses the same engine.

| Route | Method | Purpose |
| --- | --- | --- |
| `/mcp` | POST | MCP Streamable HTTP endpoint, JSON responses, fresh stateless transport per request |
| `/api/calculate` | POST | Direct JSON API with CORS and the same input schema |
| `/api/calculate` | OPTIONS | CORS preflight |
| `/` or `/health` | GET | Service metadata and attribution |

Run locally or deploy with Wrangler from the repository root:

```bash
npm run worker:dev
npm run worker:deploy
```

Point an HTTP MCP client at your deployed endpoint. `your-worker.example.workers.dev` below is only a placeholder for an optional self-deployed Worker, not a hosted BaZi Brief endpoint:

```json
{
  "mcpServers": {
    "bazi-brief-mcp-remote": {
      "url": "https://your-worker.example.workers.dev/mcp"
    }
  }
}
```

Call the direct API:

```bash
curl -s https://your-worker.example.workers.dev/api/calculate \
  -H 'content-type: application/json' \
  -d '{"birthDate":"1990-07-14","birthTime":"11:30","longitude":-0.1276,"timezone":"Europe/London","gender":"female","cityName":"London"}'
```

Invalid bodies return `400` with `error: "invalid_request"` and field-level `issues`.

## Library usage

The built package also exports the pure engine:

```ts
import { calculateTrueSolar } from "bazi-brief-mcp";

const result = calculateTrueSolar({
  birthDate: "2000-12-21",
  birthTime: "23:59",
  longitude: -0.1276,
  timezone: "Europe/London",
  gender: "female",
});
```

## Methodology & Classical Sources

The full algorithm notes, classical source citations, and edge-case conventions are published in the [BaZi Brief methodology](https://bazibrief.com/methodology). The short version:

- Li Chun (Sun at 315° apparent geocentric ecliptic longitude) starts the BaZi year and the 寅 month; months advance every 30° of solar longitude.
- Month stems follow 五虎遁 and hour stems follow 五鼠遁.
- The day changes at 23:00 true solar time (晚子時换日), and the hour stem uses the rolled day stem.
- Hidden stems, branch elements, and ten gods follow the standard ten-stem/twelve-branch tables used by the engine.
- The equation of time is the NOAA Fourier approximation; solar-term instants come from Astronomy Engine's `SearchSunLongitude`.
- Inputs are validated with Zod; the same schema backs the stdio tool, `/mcp`, and `/api/calculate`.

## Editorial Brief & PDF

This package returns natal chart facts only. The complete six-chapter core editorial brief and PDF produced from the same engine is separate; you can view the [sample brief](https://bazibrief.com/sample-brief) for its structure and depth. BaZi Brief's editorial reports and web-based services remain proprietary.

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

Tests cover the London DST Hour Pillar flip, the 23:00 late-Zi day roll, the Li Chun solar-term boundary, a 28-case regression fixture across historical DST and global zones, the real built stdio CLI subprocess (`initialize`, `listTools`, and one `calculate_bazi_true_solar_time` call), the in-memory MCP protocol contract, and the Worker HTTP MCP plus JSON API.

## License

MIT © BaZi Brief
