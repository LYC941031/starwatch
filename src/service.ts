import { loadFeed, loadHistory } from "./data.js";
import type { DataSource, Feed, FeedItem, TrendPoint } from "./types.js";

const BASIS =
  "口径：AI Unlock Hub 每日 08:30 星标快照；涨速榜按近 7 日新增排序，新项目榜按日均涨星排序；疑似刷星只标注不断言。";

function meta(feed: Feed) {
  return { dataDate: feed.date, snapshotDays: feed.snapshotDays, tracked: feed.tracked, basis: BASIS };
}

function allItems(feed: Feed): FeedItem[] {
  const seen = new Map<string, FeedItem>();
  for (const item of [...feed.velocity, ...feed.newSurge]) {
    const prev = seen.get(item.name.toLowerCase());
    seen.set(item.name.toLowerCase(), prev ? { ...item, ...prev } : item);
  }
  return [...seen.values()];
}

function findItem(feed: Feed, repo: string): FeedItem | undefined {
  const key = repo.trim().toLowerCase().replace(/^https:\/\/github\.com\//, "").replace(/\/$/, "");
  return allItems(feed).find((x) => x.name.toLowerCase() === key);
}

export function forkRate(item: FeedItem): number | null {
  return item.stars > 0 ? Math.round((item.forks / item.stars) * 1000) / 10 : null;
}

export function ageDays(item: FeedItem, dataDate: string): number | null {
  if (typeof item.ageDays === "number") return item.ageDays;
  const created = Date.parse(item.created);
  const at = Date.parse(dataDate);
  if (Number.isNaN(created) || Number.isNaN(at)) return null;
  return Math.max(0, Math.round((at - created) / 86400000));
}

/** Experience threshold (uncalibrated): age <=3d AND perDay >800 AND fork rate <2%. Flag only, never a verdict. */
export function suspiciousBasis(item: FeedItem, dataDate: string) {
  const age = ageDays(item, dataDate);
  const rate = forkRate(item);
  const checks = {
    ageDays: age,
    ageWithin3d: age !== null && age <= 3,
    perDay: item.perDay,
    perDayOver800: item.perDay > 800,
    forkRatePct: rate,
    forkRateUnder2pct: rate !== null && rate < 2,
  };
  const computed = checks.ageWithin3d && checks.perDayOver800 && checks.forkRateUnder2pct;
  return {
    flagged: item.suspicious ?? computed,
    feedFlag: item.suspicious ?? null,
    computedByRule: computed,
    rule: "年龄≤3天 且 日均涨星>800 且 fork率<2%（经验阈值，未标定）",
    checks,
    note: "标注只表示三项经验指标同时命中，不等于断言刷星；真实走红的新项目也可能命中，请结合仓库内容判断。",
  };
}

function brief(item: FeedItem, feed: Feed) {
  return {
    name: item.name, url: item.url, stars: item.stars, forks: item.forks,
    forkRatePct: forkRate(item), language: item.language,
    gain7d: item.gain ?? null, spanDays: item.spanDays ?? null,
    perDay: item.perDay, ageDays: ageDays(item, feed.date),
    suspicious: suspiciousBasis(item, feed.date).flagged,
    score: item.score ?? null, tier: item.tier || null, license: item.license || null,
    note: item.note || null,
  };
}

export async function opGetSurgeBoard(src: DataSource, board: "velocity" | "new" = "velocity", limit = 15) {
  const feed = await loadFeed(src);
  const list = (board === "new" ? feed.newSurge : feed.velocity).slice(0, Math.max(1, Math.min(limit, 15)));
  const label = board === "new" ? "新项目榜（按日均涨星）" : "涨速榜（按近7日新增）";
  const top = list[0];
  return {
    summary: `${feed.date} ${label}：跟踪 ${feed.tracked} 池、${feed.snapshotDays} 天快照。榜首 ${top ? `${top.name}（★${top.stars}，日均 ${top.perDay}）` : "无数据"}。`,
    data: { ...meta(feed), board, items: list.map((x) => brief(x, feed)) },
  };
}

export async function opGetProject(src: DataSource, repo: string) {
  const feed = await loadFeed(src);
  const item = findItem(feed, repo);
  if (!item) {
    return {
      summary: `${repo} 不在 ${feed.date} 双榜（各 15 条）内，未跟踪或未上榜，不编造数据。可先看 get_surge_board 确认当日上榜项目。`,
      data: { ...meta(feed), found: false, repo },
    };
  }
  const history = await loadHistory(src);
  const series = history?.repos[item.name] ?? item.trend ?? [];
  return {
    summary: `${item.name} ★${item.stars}，日均涨星 ${item.perDay}${item.tier ? `，评分 ${item.score} 分（${item.tier}）` : "，未评分"}。数据截至 ${feed.date}。`,
    data: {
      ...meta(feed), found: true, project: brief(item, feed),
      description: item.description, topics: item.topics,
      created: item.created, pushed: item.pushed,
      trend: series, trendDays: series.length,
      trendSource: history?.repos[item.name] ? "history-export" : "feed-trend",
    },
  };
}

export async function opCheckSuspicious(src: DataSource, repo: string) {
  const feed = await loadFeed(src);
  const item = findItem(feed, repo);
  if (!item) {
    return {
      summary: `${repo} 不在 ${feed.date} 双榜内，无数据可核查，不下判断。`,
      data: { ...meta(feed), found: false, repo },
    };
  }
  const basis = suspiciousBasis(item, feed.date);
  return {
    summary: `${item.name}：${basis.flagged ? "命中疑似刷星标注" : "未命中疑似刷星标注"}（年龄 ${basis.checks.ageDays} 天、日均 ${basis.checks.perDay}、fork 率 ${basis.checks.forkRatePct}%）。标注不断言。`,
    data: { ...meta(feed), found: true, repo: item.name, ...basis },
  };
}

export async function opCompareProjects(src: DataSource, repos: string[]) {
  const feed = await loadFeed(src);
  const rows = repos.map((repo) => {
    const item = findItem(feed, repo);
    return item ? { found: true, ...brief(item, feed) } : { found: false, name: repo };
  });
  const found = rows.filter((r) => r.found).length;
  return {
    summary: `同口径对比 ${repos.length} 个项目（${feed.date}）：${found} 个在当日双榜内，${repos.length - found} 个未上榜/未跟踪（不编造）。`,
    data: { ...meta(feed), rows },
  };
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}

export async function opProjectAfter30d(src: DataSource, repo: string) {
  const feed = await loadFeed(src);
  const item = findItem(feed, repo);
  const history = await loadHistory(src);
  const series: TrendPoint[] =
    (item && history?.repos[item.name]) || item?.trend ||
    (history ? history.repos[Object.keys(history.repos).find((k) => k.toLowerCase() === repo.trim().toLowerCase()) ?? ""] : undefined) ||
    [];
  if (!series.length) {
    return {
      summary: `${repo} 无快照序列（未跟踪或历史导出未上线且不在双榜），无法回答 30 天后状态，不编造。`,
      data: { ...meta(feed), found: false, repo, historyAvailable: history !== null },
    };
  }
  const first = series[0];
  const last = series[series.length - 1];
  const span = daysBetween(first.date, last.date);
  if (span < 30) {
    return {
      summary: `${repo} 快照序列只有 ${span} 天（${first.date} → ${last.date}，★${first.stars} → ★${last.stars}），不足 30 天，如实标注，不外推。`,
      data: { ...meta(feed), found: true, repo, enoughData: false, spanDays: span, first, last, series },
    };
  }
  const target = series.find((p) => daysBetween(first.date, p.date) >= 30) ?? last;
  const gain30 = target.stars - first.stars;
  const afterGain = last.stars - target.stars;
  const afterDays = daysBetween(target.date, last.date);
  return {
    summary: `${repo} 首日 ${first.date} ★${first.stars}，30 天后 ${target.date} ★${target.stars}（+${gain30}）；其后 ${afterDays} 天再 +${afterGain} 至 ★${last.stars}。`,
    data: {
      ...meta(feed), found: true, repo, enoughData: true, spanDays: span,
      first, at30d: target, gainFirst30d: gain30, last, gainAfter30d: afterGain, daysAfter30d: afterDays, series,
    },
  };
}

export async function opGetScoring(src: DataSource, tier?: string) {
  const feed = await loadFeed(src);
  const scored = allItems(feed)
    .filter((x) => typeof x.score === "number" && x.tier)
    .filter((x) => !tier || x.tier === tier)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .map((x) => ({ name: x.name, score: x.score, tier: x.tier, license: x.license || null, note: x.note || null, stars: x.stars }));
  return {
    summary: `${feed.date} 双榜内已评分项目 ${scored.length} 个${tier ? `（分档：${tier}）` : ""}。评分 30 分制：≥22 深耕、17–21 资产型、≤16 流量型。完整评分表见 https://aiunlockhub.com/github-stars/ 相关解读页；未上榜项目的评分不在 feed 内，不编造。`,
    data: { ...meta(feed), tier: tier ?? null, items: scored },
  };
}
