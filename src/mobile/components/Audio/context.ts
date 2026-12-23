import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import type { AudioContextValue, AudioStoreState } from './types';

export const AudioContext = createContext<AudioContextValue | null>(null);

export function useAudioContext(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('Audio 子组件必须在 <Audio> 内部使用');
  return ctx;
}

export function useAudioSelector<T>(
  selector: (state: AudioStoreState) => T,
): T {
  const { store } = useAudioContext();
  return useStore(store, selector);
}
