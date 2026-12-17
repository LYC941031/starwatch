export interface TrendPoint { date: string; stars: number; forks?: number }

export interface FeedItem {
  name: string; url: string; stars: number; forks: number;
  language: string | null; created: string; pushed: string;
  description: string; topics: string[];
  gain?: number; spanDays?: number; ageDays?: number; perDay: number;
  suspicious?: boolean;
  note?: string; score?: number | null; tier?: string; license?: string;
  trend?: TrendPoint[];
}

export interface Feed {
  date: string; snapshotDays: number; tracked: number;
  velocity: FeedItem[]; newSurge: FeedItem[];
}

export interface History {
  date: string;
  repos: Record<string, TrendPoint[]>;
}

export interface DataSource { feedUrl: string; historyUrl: string }
