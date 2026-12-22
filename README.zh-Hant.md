[English](./README.md) | 繁體中文

# bazi-brief-mcp
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bazibrief-bazi-brief-mcp-8de5fa63/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bazibrief-bazi-brief-mcp-8de5fa63)


Our MCP server for traditional Four Pillars of Destiny calculations is open source on GitHub. BaZi Brief's editorial reports and web-based services remain proprietary.

本專案是以 TypeScript 撰寫的四柱（八字）與真太陽時 MCP 伺服器。它會在排定四柱之前，依序套用經度修正、均時差、歷史夏令時間與精確節氣界線，並將未校準的鐘錶命盤與校正後的命盤並列回傳。

## 為什麼一般八字工具會把時柱排錯

多數排盤工具直接把民用鐘錶時間當成當地太陽時。位於經度 0° 卻使用 UTC+1 時，整張盤會早一小時；在倫敦西經 0.1276°，光是經度項就約為 -0.51 分鐘，一月時均時差再推移約 -5.7 分鐘。這幾分鐘就足以把 11:30 推回前一個兩小時地支，或讓 23:59 跨過 23:00 晚子時換日界線。歷史夏令時間會讓誤差更大：1990 年 7 月的倫敦使用 UTC+1，1988 年 7 月的北京使用 UTC+9。只看牆上時鐘排盤，時柱甚至日柱都會翻轉。

本伺服器會依傳入的經度與 IANA 時區決定性地完成修正，使用的是 [BaZi Brief 免費線上排盤](https://bazibrief.com/zh-hant) 的同一套引擎。

**範圍：** 本 MCP 伺服器只回傳本命四柱與真太陽時計算事實，不包含大運、起運歲數，也不包含 2027 流年解讀。

## 計算內容

- 依歷史 IANA 時區偏移將民用時間轉為 UTC，包含夏令時間與非整小時偏移。
- 真太陽時：經度修正 =（經度 × 4 分鐘/度）− UTC 偏移，即相對於鐘錶所在時區中央經線，並採用當日實際 UTC 偏移（含夏令時間）；真太陽時 = 民用時間 + 經度修正 + 均時差（NOAA 傅立葉近似）。
- 依太陽視黃經決定八字年與月：年柱在立春（315°）換年，之後每 30° 開啟下一個月。
- 四柱：月干採五虎遁、時干採五鼠遁、日柱以西元 2000-01-07 甲子為錨點，並在真太陽時 23:00 起套用晚子時換日。
- `pillarShiftCheck`：比較鐘錶四柱與真太陽時四柱，回傳 `hourPillarShifted`、`dayPillarShifted` 及變動的柱。
- 八個天干地支字元的可見五行統計（藏干另行回傳，不計入可見統計）。
- 藏干、十神、天干地支拼音，以及日主五行與陰陽。
- 完全確定性的輸出，計算時不呼叫 LLM，也不連線外部網路。

## 工具契約

工具名稱：`calculate_bazi_true_solar_time`

| 輸入 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- |
| `birthDate` | string | 是 | `YYYY-MM-DD`，有效曆法日期，範圍 1900-01-01 至 2100-12-31 |
| `birthTime` | string | 是 | `HH:mm`，24 小時制，00:00 至 23:59 |
| `longitude` | number | 是 | 十進制度數，-180 至 180，東經為正 |
| `timezone` | string | 是 | IANA 時區，例如 `Asia/Taipei`、`Europe/London` |
| `gender` | string | 是 | `male` 或 `female`；目前僅原樣回傳並用於預填報告連結，不計算大運 |
| `cityName` | string | 否 | 選填顯示標籤（1–120 字元），提供時會原樣回傳並加入預填報告連結 |

結果會同時以 JSON 文字區塊與 MCP `structuredContent` 回傳，並附帶已宣告的輸出結構描述。回應包含 `fullReportUrl`，可在 bazibrief.com 以 `utm_source=mcp` 預填同一張命盤；完整六章核心編輯簡報與 PDF 可在該站解鎖，無需重新輸入出生資料。

## 本地 stdio 模式

需要 Node.js 20 以上版本。

Claude Desktop（`claude_desktop_config.json`）與 Cursor（`mcp.json`）：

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

Claude Code：

```bash
claude mcp add bazi-brief-mcp -- npx -y bazi-brief-mcp
```

或加入專案層級的 `.mcp.json`：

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

此套件提供 `bazi-brief-mcp` 執行檔，透過 stdio 使用 MCP 協定，不需要 API 金鑰。

### 呼叫示例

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

1990-07-14 的倫敦處於英國夏令時間（UTC+1）。真太陽時為 10:24，因此時柱由壬午變為辛巳，日柱維持庚辰。

### 回應示例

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

## 遠端 HTTP 模式（Cloudflare Workers）

`worker/` 目錄提供無狀態的 Cloudflare Worker 入口，重複使用同一套引擎。

| 路由 | 方法 | 用途 |
| --- | --- | --- |
| `/mcp` | POST | MCP Streamable HTTP 端點，JSON 回應，每次請求建立全新的無狀態傳輸層 |
| `/api/calculate` | POST | 直接 JSON API，附 CORS 與相同輸入結構描述 |
| `/api/calculate` | OPTIONS | CORS 預檢請求 |
| `/` 或 `/health` | GET | 服務中繼資料與來源標註 |

在倉庫根目錄使用 Wrangler 本地執行或部署：

```bash
npm run worker:dev
npm run worker:deploy
```

將 HTTP MCP 客戶端指向已部署的端點。下方 `your-worker.example.workers.dev` 僅為自行部署 Worker 的選填佔位範例，並非 BaZi Brief 提供的託管端點：

```json
{
  "mcpServers": {
    "bazi-brief-mcp-remote": {
      "url": "https://your-worker.example.workers.dev/mcp"
    }
  }
}
```

直接呼叫 API：

```bash
curl -s https://your-worker.example.workers.dev/api/calculate \
  -H 'content-type: application/json' \
  -d '{"birthDate":"1990-07-14","birthTime":"11:30","longitude":-0.1276,"timezone":"Europe/London","gender":"female","cityName":"London"}'
```

無效的請求內容會回傳 `400`，並附上 `error: "invalid_request"` 與欄位層級的 `issues`。

## 函式庫用法

建置後的套件同時匯出純引擎：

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

## 方法論與典籍依據

完整演算法說明、典籍出處與邊界慣例發表於 [BaZi Brief 方法論](https://bazibrief.com/zh-hant/methodology)。簡要版本如下：

- 立春（太陽視黃經 315°）開啟八字年與寅月；此後太陽黃經每推進 30° 進入下一個月。
- 月干依五虎遁、時干依五鼠遁排定。
- 日柱於真太陽時 23:00 換日（晚子時換日），時干使用換日後的天干。
- 藏干、地支五行與十神依引擎採用的標準十天干十二地支表。
- 均時差採 NOAA 傅立葉近似，節氣時刻來自 Astronomy Engine 的 `SearchSunLongitude`。
- 輸入以 Zod 驗證；stdio 工具、`/mcp` 與 `/api/calculate` 共用同一份結構描述。

## 編輯簡報與 PDF

本套件只回傳本命命盤事實。以同一套引擎產出的完整六章核心編輯簡報與 PDF 為獨立產品；可查看[簡報樣例](https://bazibrief.com/zh-hant/sample-brief)了解其結構與深度。BaZi Brief 的編輯報告與網路服務仍屬專有。

## 開發

```bash
npm install
npm run typecheck
npm run build
npm test
```

測試涵蓋倫敦夏令時造成的時柱翻轉、23:00 晚子時換日、立春節氣邊界、橫跨歷史夏令時與全球時區的 28 筆回歸案例、實際建置後 stdio CLI 子程序（`initialize`、`listTools` 與一次 `calculate_bazi_true_solar_time` 呼叫）、記憶體內 MCP 協定契約，以及 Worker HTTP MCP 與 JSON API。

## 授權

MIT © BaZi Brief
