# starwatch

看懂哪个开源项目在起飞——GitHub 星标涨速、疑似刷星标注（带依据）、30 天后状态，来自每日快照。MCP server + Skill + CLI。只读，无需 API key。

[English](README.en.md) · 姊妹工具：[citewatch](https://github.com/LYC941031/citewatch)（看 AI 回答引用谁）

## 为什么

当前星数谁都能查，查不到的是时间序列：这周涨多快、起飞拐点在哪、暴涨像不像刷星、30 天后还活着吗。starwatch 就提供这些，数据来自 2026-12-02 起每日运行的快照管线。

## 工具（MCP）

| 工具 | 回答什么 |
|---|---|
| `get_surge_board` | 今日双榜：`velocity` 近 7 日新增 / `new` 新项目日均涨星 |
| `get_project` | 单项目涨速、走势序列、变现评分分档、许可证、中文解读 |
| `check_suspicious` | 疑似刷星标注**及依据**（年龄/日均/fork 率）——只标注，不断言 |
| `compare_projects` | 2–5 个项目同口径对比 |
| `project_after_30d` | 首次快照 30 天后星数与之后变化；序列不足 30 天如实标注，不外推 |
| `get_scoring` | 变现评分（30 分制：≥22 深耕、17–21 资产型、≤16 流量型），可按分档筛选 |

每个结果都带数据日期与口径。不在当日双榜的项目如实报未跟踪/未上榜，不编造。

## 使用

```bash
npx starwatch board          # 打印双榜
npx starwatch project stablyai/orca
npx starwatch mcp            # stdio 启动 MCP server
```

MCP 客户端配置：

```json
{ "mcpServers": { "starwatch": { "command": "npx", "args": ["-y", "starwatch", "mcp"] } } }
```

环境变量覆盖（URL 或本地文件路径）：`STARWATCH_FEED_URL`、`STARWATCH_HISTORY_URL`。

## 数据与口径

- 来源：[AI Unlock Hub](https://aiunlockhub.com/github-stars/) 每日 08:30 星标快照，跟踪池数百仓库，固定名单保证增益基线不断档。
- 涨速榜按近 7 日新增排序；新项目榜按日均涨星排序。
- 疑似刷星标注 = 年龄≤3 天 且 日均涨星>800 且 fork 率<2%（经验阈值，未标定）。命中只标注不删除，是提醒去核查，不是定罪。
- 评分与中文解读为编辑判断，来自 AI Unlock Hub 开源变现评分表。

## 微信小程序

同一份数据的手机版「星标风向标」，微信扫码打开，每天自动更新：

<img src="assets/miniprogram-qrcode.jpg" width="220" alt="星标风向标小程序码">

## 许可证

MIT
