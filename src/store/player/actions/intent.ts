import type { StateCreator } from 'zustand';
import type { IntentActions, PlayerStore } from '../types';

export const createIntentActions: StateCreator<
  PlayerStore,
  [],
  [],
  IntentActions
> = (set) => ({
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlayMode: (playMode) => set({ playMode }),
  setCurrentPlayingSongId: (currentPlayingSongId) =>
    set({ currentPlayingSongId }),
  // 音量：持久化的用户设置（非意图态，但同属业务可写层）。
  // 由 useAudioPlayer 的 useVolumeSync 在 audio → store 方向调用，触发持久化。
  setVolume: (volume) => set({ volume }),
});
