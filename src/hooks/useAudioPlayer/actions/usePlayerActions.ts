import { useCallback, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';

import { getNextPlayMode } from '../../../constants/playMode';
import { SWITCH_THROTTLE_MS } from '../constants';

type Deps = {
  audioEl: HTMLAudioElement | null;
  play: () => void;
  pause: () => void;
  seek: (t: number) => void;
  setIsPlaying: (v: boolean) => void;
  setCurrentPlayingSongId: (id: number) => void;
  timeScale: number;
  loadingSongIdRef: RefObject<number | null>;
  loadedSongIdRef: RefObject<number | null>;
  lastUserSwitchAtRef: RefObject<number>;
};

export function usePlayerActions(deps: Deps, store: PlayerStoreApi) {
  const {
    audioEl,
    play,
    pause,
    seek,
    setIsPlaying,
    setCurrentPlayingSongId,
    timeScale,
    loadingSongIdRef,
    loadedSongIdRef,
    lastUserSwitchAtRef,
  } = deps;

  const canPlay = useCallback(() => {
    // 如果已经请求过音频源并拿到了 src
    if (audioEl?.src) return true;

    // 如果正在请求地址，或者地址已经加载完成
    if (loadingSongIdRef.current !== null || loadedSongIdRef.current !== null) {
      return true;
    }

    // 如果列表有歌，但连请求都没发起，我们可以给底层一个机会去触发加载
    // 在架构里，只要 playList 有数据且 currentPlayingSongId 有值，useLoadSong 就会去请求
    // 所以这里可以放行，让 setIsPlaying 触发 UI，底层去加载
    return store.getState().playList.length > 0;
  }, [audioEl, loadingSongIdRef, loadedSongIdRef, store]);

  const ensurePlaying = useCallback(() => {
    // 1. 没歌，绝对不播
    if (!store.getState().playList.length) return;

    // 2. 已有播放意图，直接结束
    if (store.getState().isPlaying) return;

    // 3. 底层彻底没资源，直接拦截（防止虚假意图）
    if (!canPlay()) return;

    // 4. 一切正常，放心播放
    setIsPlaying(true);
    play();
  }, [setIsPlaying, play, canPlay, store]);

  const onTogglePlay = useCallback(() => {
    const { playList, isPlaying } = store.getState();
    if (!playList.length) return;
    const next = !isPlaying;
    //  只有想从「暂停」切到「播放」时才需要校验
    if (next && !canPlay()) {
      return;
    }

    setIsPlaying(next);
    if (next) {
      play();
    } else {
      pause();
    }
  }, [play, pause, setIsPlaying, store, canPlay]);

  const switchByOffset = useCallback(
    (offset: number) => {
      const now = Date.now();
      if (now - lastUserSwitchAtRef.current < SWITCH_THROTTLE_MS) return;
      lastUserSwitchAtRef.current = now;
      const {
        playList: list,
        currentPlayingSongId,
        playMode,
      } = store.getState();
      if (!list.length) return;

      if (playMode === 'random') {
        const nextId = store.getState().nextShuffleSongId(offset > 0 ? 1 : -1);
        if (nextId == null) return;

        const baseId = currentPlayingSongId ?? loadedSongIdRef.current;
        if (nextId === baseId) {
          seek(0);
          setIsPlaying(true);
          play();
          return;
        }

        setIsPlaying(true);
        setCurrentPlayingSongId(nextId);
        return;
      }

      const baseId = currentPlayingSongId ?? loadedSongIdRef.current;
      const index = list.findIndex((s) => s.id === baseId);
      const safeIndex = index < 0 ? 0 : index;
      const next = list[(safeIndex + offset + list.length) % list.length];
      if (!next) return;

      if (next.id === baseId) {
        seek(0);
        setIsPlaying(true);
        play();
        return;
      }

      setIsPlaying(true);
      setCurrentPlayingSongId(next.id);
    },
    [
      seek,
      play,
      setIsPlaying,
      setCurrentPlayingSongId,
      loadedSongIdRef,
      lastUserSwitchAtRef,
      store,
    ],
  );

  const playPrev = useCallback(() => switchByOffset(-1), [switchByOffset]);
  const playNext = useCallback(() => switchByOffset(1), [switchByOffset]);

  const onSwitchPlayMode = useCallback(() => {
    const { playMode, setPlayMode } = store.getState();
    const next = getNextPlayMode(playMode);
    setPlayMode(next);
    return next;
  }, [store]);

  const onSeek = useCallback(
    (seconds: number) => {
      seek(seconds);
      ensurePlaying();
    },
    [seek, ensurePlaying],
  );

  const onSeekForward = useCallback(() => {
    if (!audioEl) return;
    seek(audioEl.currentTime + timeScale);
  }, [seek, audioEl, timeScale]);

  const onSeekBackward = useCallback(() => {
    if (!audioEl) return;
    seek(Math.max(0, audioEl.currentTime - timeScale));
  }, [seek, audioEl, timeScale]);

  const onPlay = useCallback(() => {
    if (!store.getState().playList.length) return;
    setIsPlaying(true);
    play();
  }, [play, setIsPlaying, store]);

  const onPause = useCallback(() => {
    setIsPlaying(false);
    pause();
  }, [pause, setIsPlaying]);

  return {
    ensurePlaying,
    onTogglePlay,
    switchByOffset,
    playPrev,
    playNext,
    onSwitchPlayMode,
    onSeek,
    onSeekForward,
    onSeekBackward,
    onPlay,
    onPause,
  };
}
