import { useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type { PlayMode, PreloadNextConfig, SongItem } from '../../../types';
import {
  readPreloadCache,
  resolvePreloadCacheConfig,
  writePreloadCache,
  type PreloadCache,
  type PreloadPromiseMap,
} from './preloadCache';
import { preloadMediaResource } from './preloadMedia';

/** 业务可传配置：来自 behaviors.preloadNext + 与主播放器共享的跨域配置 */
export interface UsePreloadNextConfig {
  /** 下一首预加载配置 */
  preloadNext?: PreloadNextConfig;
  /** 与主播放器一致的跨域配置 */
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
}

/** 代码内部依赖：由 useAudioPlayer 注入（状态 / refs / service） */
export interface UsePreloadNextInternalDeps {
  store: PlayerStoreApi;

  currentSongId: number | null;
  currentTime: number;
  duration: number;
  playing: boolean;
  isReady: boolean;
  isLive: boolean;
  playMode: PlayMode;

  service:
    | ((
        song: SongItem,
        options?: { signal?: AbortSignal },
      ) => Promise<string | null | undefined>)
    | undefined;

  cacheRef: RefObject<PreloadCache>;
  preloadingPromisesRef?: RefObject<PreloadPromiseMap>;

  loadingSongIdRef: RefObject<number | null>;
  loadedSongIdRef: RefObject<number | null>;

  /** 切源中标记：切歌瞬态不触发预加载，避免旧歌进度/时长误触发 */
  isSwitchingSrcRef?: RefObject<boolean>;
}

function getNextSong(
  store: PlayerStoreApi,
  currentSongId: number | null,
  playMode: PlayMode,
): SongItem | null {
  const state = store.getState();
  const list = state.playList;
  if (!list.length) return null;

  if (playMode === 'single') {
    return null;
  }

  if (playMode === 'random') {
    const nextId = state.peekShuffleSongId(1);
    if (nextId == null) return null;
    return list.find((s) => s.id === nextId) ?? null;
  }

  const index = list.findIndex((s) => s.id === currentSongId);
  const safeIndex = index < 0 ? 0 : index;

  if (playMode === 'order') {
    if (safeIndex >= list.length - 1) return null;
    return list[safeIndex + 1] ?? null;
  }

  return list[(safeIndex + 1) % list.length] ?? null;
}

export function usePreloadNext(
  config: UsePreloadNextConfig,
  deps: UsePreloadNextInternalDeps,
) {
  const { preloadNext = {}, crossOrigin } = config;
  const {
    store,
    currentSongId,
    currentTime,
    duration,
    playing,
    isReady,
    isLive,
    playMode,
    service,
    cacheRef,
    preloadingPromisesRef,
    loadingSongIdRef,
    loadedSongIdRef,
    isSwitchingSrcRef,
  } = deps;

  const {
    triggerRatio = 0.8,
    remainingSeconds = 5,
    shortDurationSeconds = 15,
    timeoutMs = 4000,
    mediaPreload = 'none',
    mediaPreloadBytes = 256 * 1024,
    mediaPreloadTimeoutMs = 6000,
    mediaPreloadRespectSaveData = true,
  } = preloadNext;

  const {
    ttlMs: cacheTtlMs,
    maxSize: maxCacheSize,
    enabled: urlCacheEnabled,
  } = resolvePreloadCacheConfig(preloadNext);

  const enabled = urlCacheEnabled && (preloadNext?.enabled ?? true);

  // 记录“已触发过预加载的歌曲 id”，同一首歌进度抖动只触发一次
  const triggeredSongIdRef = useRef<number | null>(null);
  // 记录上次处理的歌曲 id，用于在主 effect 内按歌曲变化重置 triggeredSongIdRef
  const lastSongIdForTriggerRef = useRef<number | null>(null);
  const lastPlayModeForTriggerRef = useRef<PlayMode | null>(null);

  const controllersRef = useRef<Set<AbortController>>(new Set());

  // 卸载时取消全部进行中的预加载
  useEffect(() => {
    return () => {
      controllersRef.current.forEach((c) => c.abort());
      controllersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    // 歌曲变化：清空本歌的触发标记（A → B → A 后 A 可重新触发预加载）
    if (lastSongIdForTriggerRef.current !== currentSongId) {
      lastSongIdForTriggerRef.current = currentSongId;
      triggeredSongIdRef.current = null;
    }
    if (lastPlayModeForTriggerRef.current !== playMode) {
      lastPlayModeForTriggerRef.current = playMode;
      triggeredSongIdRef.current = null;
    }

    if (!enabled) return;
    // 切源中不触发，防止 currentSongId 已变而 duration/currentTime 仍是旧值
    if (isSwitchingSrcRef?.current) return;
    if (!service) return;
    if (!currentSongId) return;
    if (!playing || !isReady || isLive) return;
    if (!Number.isFinite(duration) || duration <= 0) return;

    // 当前歌曲已经触发过
    if (triggeredSongIdRef.current === currentSongId) return;

    const isShort = duration <= shortDurationSeconds;
    const ratio = isShort ? Math.min(triggerRatio, 0.5) : triggerRatio;
    const reachedRatio = currentTime >= duration * ratio;
    const reachedRemaining = duration - currentTime <= remainingSeconds;

    if (!reachedRatio && !reachedRemaining) return;

    // 标记已触发
    triggeredSongIdRef.current = currentSongId;

    const nextSong = getNextSong(store, currentSongId, playMode);
    if (!nextSong) return;

    if (
      nextSong.id === loadingSongIdRef.current ||
      nextSong.id === loadedSongIdRef.current
    ) {
      return;
    }

    if (readPreloadCache(cacheRef.current, nextSong.id)) return;

    const promiseMap = preloadingPromisesRef?.current;
    if (promiseMap?.has(nextSong.id)) return;

    const controller = new AbortController();
    controllersRef.current.add(controller);

    // 单一超时定时器：既负责 abort，也负责让 race 按时 settle
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const timeoutPromise = new Promise<string | null | undefined>((resolve) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        resolve(undefined);
      }, timeoutMs);
    });

    let promise: Promise<string | null | undefined>;
    promise = Promise.race([
      service(nextSong, { signal: controller.signal }),
      timeoutPromise,
    ])
      .then((url) => {
        if (controller.signal.aborted) return undefined;
        if (!url) return undefined;

        writePreloadCache(
          cacheRef.current,
          nextSong.id,
          url,
          cacheTtlMs,
          maxCacheSize,
        );

        // 后台预取媒体首段/元数据，不阻塞 URL promise（避免切歌等待媒体预取完成）
        if (mediaPreload !== 'none') {
          const mediaController = new AbortController();
          controllersRef.current.add(mediaController);

          preloadMediaResource(url, {
            mode: mediaPreload,
            bytes: mediaPreloadBytes,
            timeoutMs: mediaPreloadTimeoutMs,
            crossOrigin,
            respectSaveData: mediaPreloadRespectSaveData,
            signal: mediaController.signal,
          }).finally(() => {
            controllersRef.current.delete(mediaController);
          });
        }

        return url;
      })
      .catch(() => {
        // 预加载失败静默处理，不影响当前播放
        return undefined;
      })
      .finally(() => {
        // 唯一的定时器在 promise settle 后立即清理，
        // 无论正常返回还是超时，都不会留下悬挂的 setTimeout
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        controllersRef.current.delete(controller);
        if (promiseMap?.get(nextSong.id) === promise) {
          promiseMap.delete(nextSong.id);
        }
      });

    promiseMap?.set(nextSong.id, promise);
  }, [
    enabled,
    service,
    currentSongId,
    currentTime,
    duration,
    playing,
    isReady,
    isLive,
    playMode,
    store,
    cacheRef,
    preloadingPromisesRef,
    loadingSongIdRef,
    loadedSongIdRef,
    triggerRatio,
    remainingSeconds,
    shortDurationSeconds,
    cacheTtlMs,
    timeoutMs,
    maxCacheSize,
    crossOrigin,
    mediaPreload,
    mediaPreloadBytes,
    mediaPreloadTimeoutMs,
    mediaPreloadRespectSaveData,
    isSwitchingSrcRef,
  ]);
}
