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

export function hasPlaybackTimeStore(storeId: string = DEFAULT_STORE_ID) {
  return playbackTimeStoreCache.has(storeId);
}
