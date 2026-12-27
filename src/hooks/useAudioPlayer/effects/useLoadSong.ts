import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type { SongItem } from '../../../types';
import {
  DEFAULT_PRELOAD_CACHE_MAX_SIZE,
  DEFAULT_PRELOAD_CACHE_TTL_MS,
  readPreloadCache,
  removePreloadCache,
  writePreloadCache,
  type PreloadCache,
  type PreloadPromiseMap,
} from './preloadCache';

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
  /** 立即暂停（不带淡出） */
  pause: () => void;
  /** 立即暂停（显式字段，优先于 pause） */
  pauseImmediate?: () => void;
  /** 切歌/刷新链接前淡出 */
  fadeOut?: (duration?: number) => Promise<void>;
  /** 切歌淡出时长（ms） */
  switchFadeOutDuration?: number;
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

  /** 预加载 URL 缓存（按 songId），命中且未过期时跳过 service */
  preloadCacheRef?: RefObject<PreloadCache>;
  /** 进行中的预加载请求，切歌时可复用，避免重复请求 service */
  preloadingPromisesRef?: RefObject<PreloadPromiseMap>;
  /** 正常取链成功后写回缓存时的 TTL */
  preloadCacheTtlMs?: number;
  /** 正常取链成功后写回缓存时的容量上限 */
  preloadCacheMaxSize?: number;
};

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
    pauseImmediate,
    fadeOut,
    switchFadeOutDuration = 80,
    setAudioSrc,
    setIsPlaying,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
    retry,
    onLoadError,
    preloadCacheRef,
    preloadingPromisesRef,
    preloadCacheTtlMs = DEFAULT_PRELOAD_CACHE_TTL_MS,
    preloadCacheMaxSize = DEFAULT_PRELOAD_CACHE_MAX_SIZE,
  } = deps;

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

  const stopNow = pauseImmediate ?? pause;

  const loadSong = useCallback(
    async (song: SongItem | null) => {
      if (!song?.id) return false;
      if (loadingSongIdRef.current === song.id) return false;

      if (!service) {
        stopNow();
        setIsPlaying(false);
        return false;
      }

      abortCurrent();

      const controller = new AbortController();
      abortRef.current = controller;

      const token = ++loadTokenRef.current;
      loadingSongIdRef.current = song.id;
      loadedSongIdRef.current = null;

      const isStale = () =>
        token !== loadTokenRef.current ||
        controller.signal.aborted ||
        !isMountedRef.current;

      // 切歌/刷新链接前：正在播放则先淡出，再立即暂停并清源
      if (audioEl?.src && !audioEl.paused && fadeOut) {
        await fadeOut(switchFadeOutDuration);
        if (isStale()) return false;
      }

      stopNow();

      if (audioEl?.src) {
        setAudioSrc('');
      }

      const maxRetries = retry?.maxRetries ?? DEFAULT_MAX_RETRIES;
      const baseDelay = retry?.delayMs ?? DEFAULT_RETRY_DELAY_MS;

      const getCachedUrl = (songId: number): string | null => {
        const cache = preloadCacheRef?.current;
        if (!cache) return null;
        return readPreloadCache(cache, songId);
      };

      const removeCachedUrl = (songId: number) => {
        const cache = preloadCacheRef?.current;
        if (cache) removePreloadCache(cache, songId);
      };

      const saveCachedUrl = (songId: number, url: string) => {
        const cache = preloadCacheRef?.current;
        if (!cache) return;
        writePreloadCache(
          cache,
          songId,
          url,
          preloadCacheTtlMs,
          preloadCacheMaxSize,
        );
      };

      try {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          if (isStale()) return false;

          try {
            let fromCache = false;
            let url: string | null | undefined = getCachedUrl(song.id);
            if (url) {
              fromCache = true;
            }

            // 命中正在进行中的预加载请求：直接复用，避免切歌时重复请求 service
            if (!url) {
              const pending = preloadingPromisesRef?.current?.get(song.id);
              if (pending) {
                try {
                  const pendingUrl = await pending;
                  if (isStale()) return false;
                  if (pendingUrl) {
                    url = pendingUrl;
                    fromCache = true;
                  }
                } catch {
                  // 预加载失败/超时：忽略，继续走 service
                }
              }
            }

            if (!url) {
              url = await service(song, {
                signal: controller.signal,
              });
            }

            if (isStale()) return false;

            if (!url) {
              removeCachedUrl(song.id);
              stopNow();
              setIsPlaying(false);
              onLoadError?.(song, new Error('无播放地址'), attempt + 1);
              return false;
            }

            // 正常取链成功也写缓存，便于后续切回命中 / 预加载失效时兜底
            if (!fromCache) {
              saveCachedUrl(song.id, url);
            }

            loadedSongIdRef.current = song.id;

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

            // service 异常：清理可能存在的旧缓存
            removeCachedUrl(song.id);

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
            stopNow();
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
      stopNow,
      fadeOut,
      switchFadeOutDuration,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef,
      loadedSongIdRef,
      loadingSongIdRef,
      store,
      retry,
      onLoadError,
      abortCurrent,
      preloadCacheRef,
      preloadingPromisesRef,
      preloadCacheTtlMs,
      preloadCacheMaxSize,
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
      stopNow();
      setAudioSrc('');
      return;
    }

    const songId = currentSong?.id ?? null;
    const songChanged = songId !== lastSongIdRef.current;
    lastSongIdRef.current = songId;

    if (currentSong?.id === loadedSongIdRef.current) return;
    if (currentSong?.id === loadingSongIdRef.current) return;

    if (!songChanged && !isPlayingIntent) return;

    loadSong(currentSong);
  }, [
    audioEl,
    playList,
    currentSong,
    isPlayingIntent,
    loadSong,
    stopNow,
    setAudioSrc,
    loadTokenRef,
    loadedSongIdRef,
    loadingSongIdRef,
    abortCurrent,
  ]);

  return loadSong;
}
