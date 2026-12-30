export interface PreloadCacheEntry {
  url: string;
  expireAt: number;
}

export type PreloadCache = Map<number, PreloadCacheEntry>;

/** 进行中的预加载请求：songId -> Promise<url | null | undefined> */
export type PreloadPromiseMap = Map<number, Promise<string | null | undefined>>;

export const DEFAULT_PRELOAD_CACHE_TTL_MS = 5 * 60 * 1000;
export const DEFAULT_PRELOAD_CACHE_MAX_SIZE = 3;

/** 写入缓存并按容量淘汰最旧条目 */
export function writePreloadCache(
  cache: PreloadCache,
  songId: number,
  url: string,
  ttlMs: number,
  maxSize: number,
) {
  if (ttlMs <= 0 || maxSize <= 0) return;

  if (cache.has(songId)) {
    cache.delete(songId);
  }
  cache.set(songId, { url, expireAt: Date.now() + ttlMs });

  while (cache.size > maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey == null) break;
    cache.delete(oldestKey);
  }
}

/** 读取未过期缓存；过期自动删除并返回 null */
export function readPreloadCache(
  cache: PreloadCache,
  songId: number,
): string | null {
  const entry = cache.get(songId);
  if (!entry) return null;

  if (entry.expireAt <= Date.now()) {
    cache.delete(songId);
    return null;
  }

  // LRU：命中后移到最新位置
  cache.delete(songId);
  cache.set(songId, entry);

  return entry.url;
}

/** 删除指定歌曲缓存 */
export function removePreloadCache(cache: PreloadCache, songId: number) {
  cache.delete(songId);
}

import type { PreloadNextConfig } from '../../../types';

/** 统一解析 URL 缓存配置（useLoadSong / usePreloadNext 共用，避免两处重复推导） */
export function resolvePreloadCacheConfig(preloadNext?: PreloadNextConfig) {
  const ttlMs = preloadNext?.cacheTtlMs ?? DEFAULT_PRELOAD_CACHE_TTL_MS;
  const maxSize = preloadNext?.maxCacheSize ?? DEFAULT_PRELOAD_CACHE_MAX_SIZE;
  return { ttlMs, maxSize, enabled: ttlMs > 0 };
}
