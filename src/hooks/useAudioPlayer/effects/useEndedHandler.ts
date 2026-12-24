import { useEffect, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import { SWITCH_THROTTLE_MS } from '../constants';

type Deps = {
  ended: boolean;
  pause: () => void;
  seek: (t: number) => void;
  play: () => void;
  setIsPlaying: (v: boolean) => void;
  setCurrentPlayingSongId: (id: number) => void;
  loadedSongIdRef: RefObject<number | null>;
  lastEndedSwitchAtRef: RefObject<number>;
};

export function useEndedHandler(deps: Deps, store: PlayerStoreApi) {
  const {
    ended,
    pause,
    seek,
    play,
    setIsPlaying,
    setCurrentPlayingSongId,
    loadedSongIdRef,
    lastEndedSwitchAtRef,
  } = deps;

  useEffect(() => {
    if (!ended) return;
    const {
      playList: list,
      playMode: mode,
      currentPlayingSongId,
    } = store.getState();

    if (mode === 'single' || !list.length) return;

    const now = Date.now();
    if (now - lastEndedSwitchAtRef.current < SWITCH_THROTTLE_MS) return;
    lastEndedSwitchAtRef.current = now;

    // 延迟事件过滤：意图已切走
    if (currentPlayingSongId !== loadedSongIdRef.current) return;

    const index = list.findIndex((s) => s.id === loadedSongIdRef.current);
    const safeIndex = index < 0 ? 0 : index;

    if (mode === 'order' && safeIndex >= list.length - 1) {
      pause();
      setIsPlaying(false);
      return;
    }

    if (mode === 'random') {
      const nextId = store.getState().nextShuffleSongId(1);
      if (nextId == null) return;

      setIsPlaying(true);
      if (nextId === loadedSongIdRef.current) {
        seek(0);
        play();
      } else {
        setCurrentPlayingSongId(nextId);
      }
      return;
    }

    const nextIndex = (safeIndex + 1) % list.length;
    const nextSong = list[nextIndex];
    if (!nextSong) return;

    setIsPlaying(true);
    if (nextSong.id === loadedSongIdRef.current) {
      seek(0);
      play();
    } else {
      setCurrentPlayingSongId(nextSong.id);
    }
  }, [
    ended,
    pause,
    seek,
    play,
    setIsPlaying,
    setCurrentPlayingSongId,
    loadedSongIdRef,
    lastEndedSwitchAtRef,
    store,
  ]);
}
