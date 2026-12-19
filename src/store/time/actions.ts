import type { StateCreator } from 'zustand';
import type { PlaybackTimeActions, PlaybackTimeStore } from './types';

export const createPlaybackTimeActions: StateCreator<
  PlaybackTimeStore,
  [],
  [],
  PlaybackTimeActions
> = (set) => ({
  setCurrentTimeBySeconds: (seconds) => set({ currentTimeMs: seconds * 1000 }),
  setCurrentTimeByMs: (ms) => set({ currentTimeMs: ms }),
  reset: () => set({ currentTimeMs: 0 }),
});
