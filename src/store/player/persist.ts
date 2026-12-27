import {
  createJSONStorage,
  type PersistOptions,
  type PersistStorage,
  type StorageValue,
} from 'zustand/middleware';
import { playModeKeys } from '../../constants/playMode';
import { buildShuffleState } from './shuffle';
import type { PersistedState, PlayerStore } from './types';

/**
 * persist 落盘节流窗口（ms）。
 * 物理态已拆分到非持久化的 physical store，本 store 只承载意图/列表/音量的
 * 业务写入；节流用于合并快速连续写入（自动接播、批量列表操作、音量拖拽），
 * 避免每次 set 都同步序列化整份持久化白名单（含播放列表）。
 */
export const PERSIST_THROTTLE_MS = 500;

/**
 * 节流 storage：合并节流窗口内的多次 setItem，flush 时才真正序列化并写盘；
 * 页面隐藏 / 卸载时立即 flush，避免丢失窗口内的最后一次状态。
 *
 * ⚠️ 每个 store 实例必须使用独立包装（pending 槽位是单份的），
 *   多实例共用一个包装会导致后写覆盖先写、丢失前一个实例的状态。
 */
export function createThrottledStorage<S>(
  inner: PersistStorage<S>,
  wait = PERSIST_THROTTLE_MS,
): PersistStorage<S> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingName: string | null = null;
  let pendingValue: StorageValue<S> | null = null;

  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (pendingName !== null) {
      const name = pendingName;
      const value = pendingValue;
      pendingName = null;
      pendingValue = null;
      inner.setItem(name, value as StorageValue<S>);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }

  return {
    // 读（rehydrate）保持同步透传，保证 useAudioPlayer 挂载时能同步读到持久化音量
    getItem: (name) => inner.getItem(name),
    setItem: (name, value) => {
      pendingName = name;
      pendingValue = value;
      if (!timer) {
        timer = setTimeout(() => {
          timer = null;
          flush();
        }, wait);
      }
    },
    removeItem: (name) => {
      if (pendingName === name) {
        pendingName = null;
        pendingValue = null;
      }
      inner.removeItem(name);
    },
  };
}

/** SSR 容错的 localStorage 适配器（getStorage 回调不会抛错，createJSONStorage 必返回实例） */
export const playerStorage = createJSONStorage<PersistedState>(() => {
  if (typeof window === 'undefined') {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
  return window.localStorage;
}) as PersistStorage<PersistedState>;

/** 从持久化数据恢复时的校验与合并 */
const mergePersisted = (
  persisted: unknown,
  current: PlayerStore,
): PlayerStore => {
  const p = (persisted || {}) as Partial<PersistedState>;

  const playList = Array.isArray(p.playList) ? p.playList : current.playList;

  const currentPlayingSongId =
    typeof p.currentPlayingSongId === 'number' &&
    playList.some((song) => song.id === p.currentPlayingSongId)
      ? p.currentPlayingSongId
      : (playList[0]?.id ?? null);

  const playMode =
    p.playMode && playModeKeys.includes(p.playMode)
      ? p.playMode
      : current.playMode;

  const volume =
    typeof p.volume === 'number' && p.volume >= 0 && p.volume <= 1
      ? p.volume
      : current.volume;

  // 随机模式持久化恢复：shuffleOrder 不在白名单中，恢复后为空。
  // 必须在此重建随机队列，否则初始 random 会退化为按列表顺序播放。
  if (playMode === 'random' && playList.length > 0) {
    const { shuffleOrder, shuffleIndex } = buildShuffleState(
      playList,
      currentPlayingSongId,
    );
    return {
      ...current,
      playList,
      currentPlayingSongId,
      playMode,
      volume,
      shuffleOrder,
      shuffleIndex,
      pendingNextShuffleOrder: null,
    };
  }

  return {
    ...current,
    playList,
    currentPlayingSongId,
    playMode,
    volume,
    shuffleOrder: [],
    shuffleIndex: -1,
    pendingNextShuffleOrder: null,
  };
};

export const playerPersistOptions: PersistOptions<PlayerStore, PersistedState> =
  {
    name: 'player-store',
    storage: playerStorage,
    partialize: (state) => ({
      playList: state.playList,
      currentPlayingSongId: state.currentPlayingSongId,
      playMode: state.playMode,
      volume: state.volume,
    }),
    merge: mergePersisted,
  };
