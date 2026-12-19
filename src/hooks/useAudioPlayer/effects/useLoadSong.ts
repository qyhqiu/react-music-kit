import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type { SongItem } from '../../../types';

type Deps = {
  service: ((song: SongItem) => Promise<string | null | undefined>) | undefined;
  audioEl: HTMLAudioElement | null;
  currentSong: SongItem | null;
  playList: SongItem[];
  pause: () => void;
  setAudioSrc: (src: string, autoPlay?: boolean) => void;
  setIsPlaying: (v: boolean) => void;
  loadTokenRef: RefObject<number>;
  loadedSongIdRef: RefObject<number | null>;
  loadingSongIdRef: RefObject<number | null>;
};

export function useLoadSong(deps: Deps, store: PlayerStoreApi) {
  const {
    service,
    audioEl,
    currentSong,
    playList,
    pause,
    setAudioSrc,
    setIsPlaying,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
  } = deps;

  // 记录组件挂载状态
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadSong = useCallback(
    async (song: SongItem | null) => {
      if (!song?.id) return false;
      if (loadingSongIdRef.current === song.id) return false;

      if (!service) {
        pause();
        setIsPlaying(false);
        return false;
      }
      const token = ++loadTokenRef.current;
      loadingSongIdRef.current = song.id;

      loadedSongIdRef.current = null;
      // 只有在底层真正挂载了 src 的情况下，才需要暂停并清空。
      // 如果用户在极短时间内连续切了 3 首歌，第一首切歌时已经清空了 src，
      // 那么第二、第三首切歌时，这里判断为 false，直接跳过，避免重复触发 emptied 事件。
      if (audioEl?.src) {
        pause();
        setAudioSrc('');
      } else {
        // 如果因为某种极端情况没有 src 但还在播（极少见），兜底暂停一下
        pause();
      }

      try {
        const url = await service(song);

        // 竞态拦截 + 卸载拦截
        if (token !== loadTokenRef.current || !isMountedRef.current)
          return false;

        if (!url) {
          pause();
          setIsPlaying(false);
          return false;
        }
        loadedSongIdRef.current = song.id;

        // 获取最新意图状态
        const latestIntent = store.getState().isPlaying;
        setAudioSrc(url, latestIntent);
        return true;
      } catch (error) {
        if (token !== loadTokenRef.current || !isMountedRef.current)
          return false;

        console.error(
          error instanceof Error ? error.message : '获取播放地址失败',
        );
        pause();
        setIsPlaying(false);
        return false;
      } finally {
        if (token === loadTokenRef.current) {
          loadingSongIdRef.current = null;
        }
      }
    },
    [
      service,
      audioEl,
      pause,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef,
      loadedSongIdRef,
      loadingSongIdRef,
      store,
    ],
  );

  // 对账 Effect：监听列表和当前歌曲
  useEffect(() => {
    if (!audioEl) return;

    if (!playList.length) {
      loadedSongIdRef.current = null;
      loadingSongIdRef.current = null;
      loadTokenRef.current += 1;
      setAudioSrc('');
      return;
    }

    if (currentSong?.id === loadedSongIdRef.current) return;
    if (currentSong?.id === loadingSongIdRef.current) return;

    loadSong(currentSong);
  }, [
    audioEl,
    playList,
    currentSong,
    loadSong,
    setAudioSrc,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
  ]);

  return loadSong;
}
