import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type { PreloadNextConfig, SongItem } from '../../../types';
import {
  readPreloadCache,
  removePreloadCache,
  resolvePreloadCacheConfig,
  writePreloadCache,
  type PreloadCache,
  type PreloadPromiseMap,
} from './preloadCache';

/** 业务可传配置：来自 props / behaviors.network / behaviors.preloadNext */
export interface UseLoadSongConfig {
  /** 取链服务 */
  service:
    | ((
        song: SongItem,
        options?: { signal?: AbortSignal },
      ) => Promise<string | null | undefined>)
    | undefined;
  /** 取链重试策略（来自 behaviors.network.loadRetry） */
  retry?: {
    maxRetries?: number;
    delayMs?: number;
  };
  /** 最终加载失败回调（来自 props.onLoadError） */
  onLoadError?: (song: SongItem, error: unknown, attempts: number) => void;
  /** 开始加载（进入取链/缓存命中/重试循环前） */
  onLoadStart?: (song: SongItem) => void;
  /** 一次尝试失败，即将发起第 attempt 次重试（1-based） */
  onLoadRetry?: (song: SongItem, attempt: number, error: unknown) => void;
  /** 成功获得 URL（含缓存/预加载命中） */
  onLoadSuccess?: (song: SongItem, url: string) => void;
  /**
   * 下一首预加载配置（来自 behaviors.preloadNext）。
   * useLoadSong 仅使用其中的 URL 缓存 TTL / 容量字段；
   * ttl <= 0 表示禁用缓存读写。
   */
  preloadNext?: PreloadNextConfig;
}

/** 代码内部依赖：由 useAudioPlayer 注入（状态 / setter / refs） */
export interface UseLoadSongInternalDeps {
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

  /** 预加载 URL 缓存（按 songId）；禁用时内部自动忽略 */
  preloadCacheRef?: RefObject<PreloadCache>;
  /** 进行中的预加载请求，切歌时可复用 */
  preloadingPromisesRef?: RefObject<PreloadPromiseMap>;
}

const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 1000;

/** 结构判断取消错误：兼容原生 AbortError、axios CanceledError / ERR_CANCELED，不依赖 axios */
function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { name?: unknown; code?: unknown };
  return (
    e.name === 'AbortError' ||
    e.name === 'CanceledError' ||
    e.code === 'ERR_CANCELED'
  );
}

export function useLoadSong(
  config: UseLoadSongConfig,
  deps: UseLoadSongInternalDeps,
  store: PlayerStoreApi,
) {
  const {
    service,
    retry,
    onLoadError,
    onLoadStart,
    onLoadRetry,
    onLoadSuccess,
    preloadNext,
  } = config;
  const {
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
    preloadCacheRef,
    preloadingPromisesRef,
  } = deps;

  // URL 缓存配置统一解析（与 usePreloadNext 共用 resolvePreloadCacheConfig）
  const {
    ttlMs: preloadTtlMs,
    maxSize: preloadMaxSize,
    enabled: urlCacheEnabled,
  } = resolvePreloadCacheConfig(preloadNext);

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
      // 进入加载：通知 loading（切歌淡出前也先发，UI 可展示加载态）
      onLoadStart?.(song);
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

      // 缓存读写受 urlCacheEnabled 统一控制（与 usePreloadNext 一致）
      const getCachedUrl = (songId: number): string | null => {
        if (!urlCacheEnabled) return null;
        const cache = preloadCacheRef?.current;
        if (!cache) return null;
        return readPreloadCache(cache, songId);
      };

      const removeCachedUrl = (songId: number) => {
        if (!urlCacheEnabled) return;
        const cache = preloadCacheRef?.current;
        if (cache) removePreloadCache(cache, songId);
      };

      const saveCachedUrl = (songId: number, url: string) => {
        if (!urlCacheEnabled) return;
        const cache = preloadCacheRef?.current;
        if (!cache) return;
        writePreloadCache(cache, songId, url, preloadTtlMs, preloadMaxSize);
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
              url = await service(song, { signal: controller.signal });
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
            // 成功获取到 URL（含缓存/预加载命中）
            onLoadSuccess?.(song, url);

            const latestIntent = store.getState().isPlaying;
            setAudioSrc(url, latestIntent);
            return true;
          } catch (error) {
            // 主动取消不重试：isStale 兜外部 signal 取消；isAbortError 兜内部取消/跨 realm/axios
            if (isStale() || isAbortError(error)) {
              return false;
            }

            // service 异常：清理可能存在的旧缓存
            removeCachedUrl(song.id);

            if (attempt < maxRetries) {
              // 即将发起第 attempt + 1 次重试（1-based）
              onLoadRetry?.(song, attempt + 1, error);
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
      retry,
      onLoadError,
      onLoadStart,
      onLoadRetry,
      onLoadSuccess,
      audioEl,
      fadeOut,
      switchFadeOutDuration,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef,
      loadedSongIdRef,
      loadingSongIdRef,
      store,
      abortCurrent,
      stopNow,
      preloadCacheRef,
      preloadingPromisesRef,
      preloadTtlMs,
      preloadMaxSize,
      urlCacheEnabled,
    ],
  );

  // 对账 Effect：监听列表、当前歌曲；失败后用户再次点击播放也可重试
  useEffect(() => {
    if (!audioEl) return;

    if (!playList.length) {
      // 幂等守卫：三个引用均为空说明已复位过（初始挂载或上次清空），直接跳过。
      // 若每次 render 都重复 setAudioSrc('') → el.load() → 'emptied' 事件 →
      // handleEmptied 的 setSeekable([]) 等新数组状态 → 重渲染 → 无限循环
      // （Maximum update depth exceeded）
      if (
        loadedSongIdRef.current === null &&
        loadingSongIdRef.current === null &&
        lastSongIdRef.current === null
      ) {
        return;
      }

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
