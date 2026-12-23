import { createStore } from 'zustand/vanilla';
import type { AudioStoreState } from '../types';

export function createAudioStore(initial: AudioStoreState) {
  return createStore<AudioStoreState>()(() => initial);
}

export type AudioStore = ReturnType<typeof createAudioStore>;
