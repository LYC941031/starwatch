import { readFile } from "node:fs/promises";
import type { DataSource, Feed, History } from "./types.js";

export const DEFAULT_FEED_URL = "https://aiunlockhub.com/data/miniprogram-feed.json";
export const DEFAULT_HISTORY_URL = "https://aiunlockhub.com/data/snapshots-export.json";
const TTL_MS = 60 * 60 * 1000; // 1 hour in-memory cache

export function sourceFromEnv(env: NodeJS.ProcessEnv = process.env): DataSource {
  return {
    feedUrl: env.STARWATCH_FEED_URL || DEFAULT_FEED_URL,
    historyUrl: env.STARWATCH_HISTORY_URL || DEFAULT_HISTORY_URL,
  };
}

async function loadJson(location: string): Promise<unknown> {
  if (/^https?:\/\//.test(location)) {
    const res = await fetch(location);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${location}`);
    return res.json();
  }
  return JSON.parse(await readFile(location, "utf8"));
}

interface CacheEntry<T> { at: number; value: T }
const cache = new Map<string, CacheEntry<unknown>>();

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined;
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export function loadFeed(src: DataSource): Promise<Feed> {
  return cached(`feed:${src.feedUrl}`, async () => (await loadJson(src.feedUrl)) as Feed);
}

/** History export may not be live yet (404): return null so callers degrade to feed trend. */
export function loadHistory(src: DataSource): Promise<History | null> {
  return cached(`history:${src.historyUrl}`, async () => {
    try {
      return (await loadJson(src.historyUrl)) as History;
    } catch {
      return null;
    }
  });
}

export function clearCache(): void { cache.clear(); }
