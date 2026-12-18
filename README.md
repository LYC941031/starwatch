# starwatch

Watch which open-source projects are taking off — GitHub star velocity, suspicious-star flags with stated basis, and 30-day follow-up, from daily snapshots. MCP server + skill + CLI. Read-only, no API key.

[中文说明](README.zh-CN.md) · Sister tool: [citewatch](https://github.com/LYC941031/citewatch) (watch who AI answers cite)

## Why

Anyone can look up a repo's current star count. What you can't get from GitHub is the time series: how fast it gained this week, where the takeoff kink is, whether the spike matches a suspicious pattern, and whether it was still alive 30 days later. starwatch serves exactly that, from a daily snapshot pipeline running since 2026-12-02.

## Tools (MCP)

| Tool | What it answers |
|---|---|
| `get_surge_board` | Today's boards: `velocity` (stars gained, last 7 days) / `new` (brand-new repos by stars/day) |
| `get_project` | One project's velocity, trend series, monetization score/tier, license, note |
| `check_suspicious` | Suspicious-star flag **with its basis** (age, stars/day, fork rate) — a flag, never a verdict |
| `compare_projects` | 2–5 projects on the same basis |
| `project_after_30d` | Stars 30 days after first snapshot, and since; short series say so, no extrapolation |
| `get_scoring` | Monetization scoring (30-pt: ≥22 deep-dive, 17–21 asset, ≤16 traffic), optional tier filter |

Every result carries the data date and basis. Projects absent from today's boards are reported as not tracked — never invented.

## Use

```bash
npx starwatch board          # print both boards
npx starwatch project stablyai/orca
npx starwatch mcp            # MCP server on stdio
```

MCP client config:

```json
{ "mcpServers": { "starwatch": { "command": "npx", "args": ["-y", "starwatch", "mcp"] } } }
```

Env overrides (URL or local file path): `STARWATCH_FEED_URL`, `STARWATCH_HISTORY_URL`.

## Data & basis

- Source: [AI Unlock Hub](https://aiunlockhub.com/github-stars/) daily star snapshots (08:30 CST), tracked pool of a few hundred repos with a fixed watchlist so gain baselines don't break.
- Velocity board ranks by stars gained over the last 7 days; new-project board by lifetime stars/day.
- Suspicious flag = age ≤3 days **and** >800 stars/day **and** fork rate <2% (experience threshold, uncalibrated). Flagged projects stay listed; the flag is a prompt to inspect, not an accusation.
- Scores/notes are editorial, from the AI Unlock Hub monetization scoring table.

## WeChat Mini Program

The same data on your phone — scan with WeChat to open 星标风向标 (Star Vane), updated daily:

<img src="assets/miniprogram-qrcode.jpg" width="220" alt="星标风向标 mini program QR code">

## License

MIT
