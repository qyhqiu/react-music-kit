import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';

import type {
  HistoryConfig,
  HistorySongSnapshot,
  PlayHistoryRecord,
} from './types';

const DEFAULT_MAX_RECORDS = 1000;
const DEFAULT_DEDUPE_WINDOW_MS = 30_000;

export interface HistoryState {
  records: PlayHistoryRecord[];

  addRecord: (input: {
    song: HistorySongSnapshot;
    playedAt?: number;
    playedMs?: number;
    /** 本次达标阈值（ms），来自 'played' 事件的 thresholdMs */
    thresholdMs?: number;
    context?: PlayHistoryRecord['context'];
  }) => void;

  removeRecord: (recordId: string) => void;
  removeSong: (songId: number) => void;
  clear: () => void;
}

export type HistoryStoreApi = StoreApi<HistoryState>;

/**
 * 创建播放历史 store（纯工厂，无模块级单例）。
 * 实例生命周期由 `useHistory` 按 namespace（账号）统一管理：
 * 切换账号 → 旧实例清理 + 新实例重新 hydrate；卸载/登出 → 自动 detach。
 */
export function createHistoryStore(
  config: HistoryConfig = {},
): HistoryStoreApi {
  const {
    maxRecords = DEFAULT_MAX_RECORDS,
    dedupeWindowMs = DEFAULT_DEDUPE_WINDOW_MS,
  } = config;

  return createStore<HistoryState>((set, get) => ({
    records: [],

    addRecord: ({
      song,
      playedAt = Date.now(),
      playedMs,
      thresholdMs,
      context,
    }) => {
      const prev = get().records;

      // 幂等：窗口内同歌只累加 playedMs，不产生新流水
      const lastSame = prev.find((r) => r.song.id === song.id);
      if (lastSame && playedAt - lastSame.playedAt < dedupeWindowMs) {
        if (playedMs || thresholdMs) {
          set({
            records: prev.map((r) =>
              r.recordId === lastSame.recordId
                ? {
                    ...r,
                    playedMs: playedMs
                      ? (r.playedMs ?? 0) + playedMs
                      : r.playedMs,
                    thresholdMs: thresholdMs ?? r.thresholdMs,
                  }
                : r,
            ),
          });
        }
        return;
      }

      const record: PlayHistoryRecord = {
        recordId: `${song.id}-${playedAt}`,
        song,
        playedAt,
        playedMs,
        thresholdMs,
        context,
      };

      const next = [record, ...prev];
      set({
        records: next.length > maxRecords ? next.slice(0, maxRecords) : next,
      });
    },

    removeRecord: (recordId) =>
      set({ records: get().records.filter((r) => r.recordId !== recordId) }),

    removeSong: (songId) =>
      set({ records: get().records.filter((r) => r.song.id !== songId) }),

    clear: () => set({ records: [] }),
  }));
}
