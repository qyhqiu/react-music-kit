import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type { SongItem } from '../../../types';

type Deps = {
  service:
    | ((
        song: SongItem,
        options?: { signal?: AbortSignal },
      ) => Promise<string | null | undefined>)
    | undefined;
  audioEl: HTMLAudioElement | null;
  currentSong: SongItem | null;
  playList: SongItem[];
  /** 当前播放意图；失败后用户再次点击播放时可触发重新加载 */
  isPlayingIntent: boolean;
  pause: () => void;
  setAudioSrc: (src: string, autoPlay?: boolean) => void;
  setIsPlaying: (v: boolean) => void;
  loadTokenRef: RefObject<number>;
  loadedSongIdRef: RefObject<number | null>;
  loadingSongIdRef: RefObject<number | null>;
  retry?: {
    maxRetries?: number;
    delayMs?: number;
  };
  onLoadError?: (song: SongItem, error: unknown, attempts: number) => void;
};

/** 最多重试 3 次，间隔 1s */
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 1000;

export function useLoadSong(deps: Deps, store: PlayerStoreApi) {
  const {
    service,
    audioEl,
    currentSong,
    playList,
    isPlayingIntent,
    pause,
    setAudioSrc,
    setIsPlaying,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
    retry,
    onLoadError,
  } = deps;

  // 记录组件挂载状态
  const isMountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const lastSongIdRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const abortCurrent = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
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

      abortCurrent();

      const controller = new AbortController();
      abortRef.current = controller;

      const token = ++loadTokenRef.current;
      loadingSongIdRef.current = song.id;
      loadedSongIdRef.current = null;

      // 切歌/刷新链接前静默旧音频
      if (audioEl?.src) {
        pause();
        setAudioSrc('');
      } else {
        pause();
      }

      const maxRetries = retry?.maxRetries ?? DEFAULT_MAX_RETRIES;
      const baseDelay = retry?.delayMs ?? DEFAULT_RETRY_DELAY_MS;

      const isStale = () =>
        token !== loadTokenRef.current ||
        controller.signal.aborted ||
        !isMountedRef.current;

      try {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          if (isStale()) return false;

          try {
            const url = await service(song, {
              signal: controller.signal,
            });

            if (isStale()) return false;

            if (!url) {
              pause();
              setIsPlaying(false);
              onLoadError?.(song, new Error('无播放地址'), attempt + 1);
              return false;
            }

            loadedSongIdRef.current = song.id;

            // 获取最新意图状态
            const latestIntent = store.getState().isPlaying;
            setAudioSrc(url, latestIntent);
            return true;
          } catch (error) {
            // 主动取消不重试
            if (
              isStale() ||
              (error instanceof DOMException && error.name === 'AbortError')
            ) {
              return false;
            }

            if (attempt < maxRetries) {
              const delay = baseDelay * Math.pow(2, attempt);
              await new Promise<void>((resolve) => {
                setTimeout(resolve, delay);
              });
              if (isStale()) return false;
              continue;
            }

            console.error(
              error instanceof Error ? error.message : '获取播放地址失败',
            );
            onLoadError?.(song, error, attempt + 1);
            pause();
            setIsPlaying(false);
            return false;
          }
        }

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
      retry,
      onLoadError,
      abortCurrent,
    ],
  );

  // 对账 Effect：监听列表、当前歌曲；失败后用户再次点击播放也可重试
  useEffect(() => {
    if (!audioEl) return;

    if (!playList.length) {
      abortCurrent();
      loadedSongIdRef.current = null;
      loadingSongIdRef.current = null;
      loadTokenRef.current += 1;
      lastSongIdRef.current = null;
      setAudioSrc('');
      return;
    }

    const songId = currentSong?.id ?? null;
    const songChanged = songId !== lastSongIdRef.current;
    lastSongIdRef.current = songId;

    if (currentSong?.id === loadedSongIdRef.current) return;
    if (currentSong?.id === loadingSongIdRef.current) return;

    // 同一首歌、非播放意图变化（例如失败后 setIsPlaying(false)）不重复自动重试；
    // 用户再次点击播放（isPlayingIntent 变 true）时才允许重新加载
    if (!songChanged && !isPlayingIntent) return;

    loadSong(currentSong);
  }, [
    audioEl,
    playList,
    currentSong,
    isPlayingIntent,
    loadSong,
    setAudioSrc,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
    abortCurrent,
  ]);

  return loadSong;
}
