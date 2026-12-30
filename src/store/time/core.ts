import { createStore } from 'zustand/vanilla';
import { createPlaybackTimeActions } from './actions';
import { initialPlaybackTimeState } from './state';
import type { PlaybackTimeStore } from './types';

export type PlaybackTimeStoreApi = ReturnType<typeof createPlaybackTimeStore>;

export const DEFAULT_STORE_ID = '__default__';
const playbackTimeStoreCache = new Map<string, PlaybackTimeStoreApi>();

export function createPlaybackTimeStore() {
  return createStore<PlaybackTimeStore>()((...args) => ({
    ...initialPlaybackTimeState,
    ...createPlaybackTimeActions(...args),
  }));
}

export function getOrCreatePlaybackTimeStore(
  storeId: string = DEFAULT_STORE_ID,
): PlaybackTimeStoreApi {
  if (!playbackTimeStoreCache.has(storeId)) {
    playbackTimeStoreCache.set(storeId, createPlaybackTimeStore());
  }
  return playbackTimeStoreCache.get(storeId)!;
}

export function removePlaybackTimeStore(storeId: string = DEFAULT_STORE_ID) {
  playbackTimeStoreCache.delete(storeId);
}

/** 引用计数（见 player core 的 acquirePlayerStore 说明） */
const playbackTimeStoreRefCount = new Map<string, number>();

export function acquirePlaybackTimeStore(
  storeId: string = DEFAULT_STORE_ID,
): PlaybackTimeStoreApi {
  const count = playbackTimeStoreRefCount.get(storeId) ?? 0;
  playbackTimeStoreRefCount.set(storeId, count + 1);
  return getOrCreatePlaybackTimeStore(storeId);
}

export function releasePlaybackTimeStore(
  storeId: string = DEFAULT_STORE_ID,
): void {
  const count = (playbackTimeStoreRefCount.get(storeId) ?? 1) - 1;
  if (count <= 0) {
    playbackTimeStoreRefCount.delete(storeId);
    removePlaybackTimeStore(storeId);
  } else {
    playbackTimeStoreRefCount.set(storeId, count);
  }
}

export function hasPlaybackTimeStore(storeId: string = DEFAULT_STORE_ID) {
  return playbackTimeStoreCache.has(storeId);
}
