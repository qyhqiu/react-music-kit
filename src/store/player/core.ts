import { persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

import { createIntentActions } from './actions/intent';
import { createPlaylistActions } from './actions/playlist';
import {
  createThrottledStorage,
  playerPersistOptions,
  playerStorage,
} from './persist';
import { initialPlayerState } from './state';
import type { PlayerStore } from './types';

/** 对外暴露的 Store 实例类型（仅内部/类型声明使用） */
export type PlayerStoreApi = ReturnType<typeof createPlayerStore>;

export const DEFAULT_STORE_ID = '__default__';
const playerStoreCache = new Map<string, PlayerStoreApi>();

/** 创建独立的持久化 Player Store 实例（内部专用） */
export function createPlayerStore(storeId: string) {
  return createStore<PlayerStore>()(
    persist(
      (...args) => ({
        ...initialPlayerState,
        ...createIntentActions(...args),
        ...createPlaylistActions(...args),
      }),
      {
        ...playerPersistOptions,
        name: `player-store_${storeId}`,
        storage: createThrottledStorage(playerStorage),
      },
    ),
  );
}

/** 获取或创建指定实例（内部/非 React 环境使用） */
export function getOrCreatePlayerStore(
  storeId: string = DEFAULT_STORE_ID,
): PlayerStoreApi {
  if (!playerStoreCache.has(storeId)) {
    playerStoreCache.set(storeId, createPlayerStore(storeId));
  }
  return playerStoreCache.get(storeId)!;
}

/**
 * 删除指定实例的内存缓存（播放器彻底卸载 / 弹窗关闭时调用）。
 * ⚠️ 仅清理内存，不删除 localStorage 持久化数据。
 * ⚠️ 调用前确保没有组件仍在订阅/持有该实例。
 */
export function removePlayerStore(storeId: string = DEFAULT_STORE_ID) {
  playerStoreCache.delete(storeId);
}

/** 引用计数：播放器挂载时 acquire（getOrCreate + 计数），卸载时 release（归零时从 Map 删除，
 * 避免长生命周期页面反复挂载不同 audioId 造成实例泄漏）。订阅方 hooks 仍走 getOrCreate，不计入计数。 */
const playerStoreRefCount = new Map<string, number>();

export function acquirePlayerStore(
  storeId: string = DEFAULT_STORE_ID,
): PlayerStoreApi {
  const count = playerStoreRefCount.get(storeId) ?? 0;
  playerStoreRefCount.set(storeId, count + 1);
  return getOrCreatePlayerStore(storeId);
}

export function releasePlayerStore(storeId: string = DEFAULT_STORE_ID): void {
  const count = (playerStoreRefCount.get(storeId) ?? 1) - 1;
  if (count <= 0) {
    playerStoreRefCount.delete(storeId);
    removePlayerStore(storeId);
  } else {
    playerStoreRefCount.set(storeId, count);
  }
}

/** 判断指定实例是否已创建 */
export function hasPlayerStore(storeId: string = DEFAULT_STORE_ID) {
  return playerStoreCache.has(storeId);
}
