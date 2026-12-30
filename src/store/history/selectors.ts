import type { HistoryState } from './core';
import type { RecentPlayItem } from './types';

/** 流水 → 最近播放（按 songId 去重，保留最新 + 累计次数 + 累计时长） */
export function selectRecentPlays(
  state: Pick<HistoryState, 'records'>,
  limit = 100,
): RecentPlayItem[] {
  const map = new Map<number, RecentPlayItem>();

  for (const r of state.records) {
    const existing = map.get(r.song.id);
    if (existing) {
      existing.playCount += 1;
      existing.totalPlayedMs += r.playedMs ?? 0;
      // records 已按最新在前，首次遇到即最新
      if (r.playedAt > existing.lastPlayedAt) {
        existing.lastPlayedAt = r.playedAt;
        existing.song = r.song;
      }
    } else {
      map.set(r.song.id, {
        song: r.song,
        lastPlayedAt: r.playedAt,
        playCount: 1,
        totalPlayedMs: r.playedMs ?? 0,
      });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
    .slice(0, limit);
}
