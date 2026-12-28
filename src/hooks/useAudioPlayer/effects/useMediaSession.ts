import { useEffect, useRef } from 'react';

import type { ArtworkItem, SongItem } from '../../../types';

/** artwork 条目（兼容 MediaImage 结构） */

export interface UseMediaSessionDeps {
  /** 是否启用，默认 false */
  enabled?: boolean;
  /** 当前歌曲 */
  currentSong: SongItem | null;
  /** 物理播放状态（真实在播） */
  playing: boolean;
  /** 当前播放时间（秒） */
  currentTime: number;
  /** 总时长（秒） */
  duration: number;
  /** 当前倍速 */
  playbackRate: number;
  /** 是否直播（直播不设置进度 positionState） */
  isLive?: boolean;

  /** 系统触发播放（应同步意图态） */
  onPlay: () => void;
  /** 系统触发暂停（应同步意图态） */
  onPause: () => void;
  /**
   * 系统触发 stop（停止/释放）。
   * 未传时回退到 onPause，兼容旧调用。
   * 通常业务实现为：pause + seek(0) / 清空当前曲状态。
   */
  onStop?: () => void;
  /** 上一首 */
  onPrev: () => void;
  /** 下一首 */
  onNext: () => void;
  /**
   * 系统 seekto。
   * 这里应传底层 seek，而不是会 ensurePlaying 的业务 onSeek，
   * 避免锁屏拖进度条改变当前播放/暂停意图。
   */
  onSeek: (time: number) => void;
  /** 可选：系统请求 fastSeek（seekto 的 fastSeek=true） */
  onFastSeek?: (time: number) => void;
  /** 快进：系统未给 seekOffset 时使用业务默认步长 */
  onSeekForward: () => void;
  /** 快退 */
  onSeekBackward: () => void;

  /**
   * 可选：自定义 artwork 列表。
   * 优先于内置的 URL 尺寸适配；返回空数组时仍会回退内置逻辑。
   */
  getArtwork?: (song: SongItem) => ArtworkItem[];
}

function isMediaSessionSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaSession === 'object' &&
    navigator.mediaSession !== null &&
    typeof navigator.mediaSession.setActionHandler === 'function'
  );
}

function getArtworkUrl(song: SongItem | null | undefined): string | undefined {
  return song?.album?.picUrl || song?.artist?.img1v1Url || undefined;
}

function getArtworkMime(url: string): string | undefined {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return undefined;
}

/** 常用 artwork 尺寸（Android 锁屏 / 蓝牙 / 通知栏通常需要多尺寸） */
const ARTWORK_SIZES = [96, 128, 192, 256, 384, 512] as const;

/**
 * 网易云音乐：?param=WxH 或 ?param=WyH
 * 例：xxx.jpg?param=300y300 -> xxx.jpg?param=512y512
 */
function replaceNeteaseParam(url: string, size: number): string | null {
  if (!/[?&]param=/i.test(url)) return null;
  const next = url.replace(/([?&]param=)\d+[xy]\d+/i, `$1${size}y${size}`);
  return next !== url ? next : null;
}

/**
 * QQ 音乐：路径片段 R300x300M000
 * 例：T002R300x300M000xxx.jpg -> T002R512x512M000xxx.jpg
 */
function replaceQQSize(url: string, size: number): string | null {
  if (!/R\d+x\d+M000/i.test(url)) return null;
  const next = url.replace(/R\d+x\d+M000/i, `R${size}x${size}M000`);
  return next !== url ? next : null;
}

/**
 * Apple Music：路径片段 100x100bb
 * 例：xxx/100x100bb.jpg -> xxx/512x512bb.jpg
 */
function replaceAppleMusicSize(url: string, size: number): string | null {
  if (!/\d+x\d+bb/i.test(url)) return null;
  const next = url.replace(/\d+x\d+bb/i, `${size}x${size}bb`);
  return next !== url ? next : null;
}

/**
 * 尝试把 URL 转换为指定尺寸。
 * 只对明确支持的平台规则做替换；未知平台返回 null，不盲猜。
 */
function buildSizedUrl(url: string, size: number): string | null {
  return (
    replaceNeteaseParam(url, size) ??
    replaceQQSize(url, size) ??
    replaceAppleMusicSize(url, size)
  );
}

/**
 * 构建多尺寸 artwork：
 * - 若业务传入 getArtwork，优先使用；
 * - 若 URL 支持已知平台的尺寸参数，生成多分辨率变体，并保留原图兜底；
 * - 未知平台不猜 URL，使用同一原图声明多尺寸，由系统选择/缩放。
 */
function getArtworkList(
  song: SongItem | null | undefined,
  customGetArtwork?: (song: SongItem) => ArtworkItem[],
): ArtworkItem[] {
  if (!song) return [];

  if (customGetArtwork) {
    try {
      const custom = customGetArtwork(song);
      if (custom.length > 0) return custom;
    } catch (e) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[MediaSession] getArtwork 执行失败，回退内置逻辑', e);
      }
    }
  }

  const baseUrl = getArtworkUrl(song);
  if (!baseUrl) return [];

  const type = getArtworkMime(baseUrl);
  const result: ArtworkItem[] = [];
  const seen = new Set<string>();

  const push = (src: string, sizes: string) => {
    const key = `${src}|${sizes}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({
      src,
      sizes,
      ...(type ? { type } : {}),
    });
  };

  let hasVariant = false;

  for (const size of ARTWORK_SIZES) {
    const sized = buildSizedUrl(baseUrl, size);
    if (sized) {
      hasVariant = true;
      push(sized, `${size}x${size}`);
    }
  }

  if (!hasVariant) {
    // 未知平台：不猜 URL，同一原图声明多尺寸，由系统按需缩放
    for (const size of ARTWORK_SIZES) {
      push(baseUrl, `${size}x${size}`);
    }
  } else {
    // 已生成变体：仍保留原图作为兜底（尺寸按最大档声明）
    push(baseUrl, '512x512');
  }

  return result;
}

// 同一 action 只警告一次，避免多实例/多次 effect 刷屏
const warnedActions = new Set<string>();

function warnActionOnce(action: string) {
  if (process.env.NODE_ENV === 'production') return;
  if (warnedActions.has(action)) return;
  warnedActions.add(action);
  console.warn(`[MediaSession] Action "${action}" not supported`);
}

export function useMediaSession({
  enabled = false,
  currentSong,
  playing,
  currentTime,
  duration,
  playbackRate,
  isLive = false,
  onPlay,
  onPause,
  onStop,
  onPrev,
  onNext,
  onSeek,
  onFastSeek,
  onSeekForward,
  onSeekBackward,
  getArtwork,
}: UseMediaSessionDeps) {
  const supported = isMediaSessionSupported();

  // 回调统一放 ref，action handler 只绑定一次，避免每次播放/切歌重绑
  const handlersRef = useRef({
    onPlay,
    onPause,
    onStop,
    onPrev,
    onNext,
    onSeek,
    onFastSeek,
    onSeekForward,
    onSeekBackward,
  });

  useEffect(() => {
    handlersRef.current = {
      onPlay,
      onPause,
      onStop,
      onPrev,
      onNext,
      onSeek,
      onFastSeek,
      onSeekForward,
      onSeekBackward,
    };
  }, [
    onPlay,
    onPause,
    onStop,
    onPrev,
    onNext,
    onSeek,
    onFastSeek,
    onSeekForward,
    onSeekBackward,
  ]);

  // currentTime 实时快照（seekforward/backward 优先使用系统 offset）
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  // 1. 元数据（歌名 / 歌手 / 专辑 / 多尺寸封面）
  useEffect(() => {
    if (!enabled || !supported) return;

    if (!currentSong) {
      try {
        navigator.mediaSession.metadata = null;
      } catch {
        /* ignore */
      }
      return;
    }

    if (typeof MediaMetadata === 'undefined') return;

    try {
      const artwork = getArtworkList(currentSong, getArtwork);

      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong?.name || '未知歌曲',
        artist: currentSong?.artist?.name || '未知歌手',
        album: currentSong?.album?.name || '未知专辑',
        artwork: artwork as MediaImage[],
      });
    } catch (e) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[MediaSession] 更新媒体信息失败', e);
      }
    }
  }, [enabled, supported, currentSong, getArtwork]);

  // 2. 绑定系统媒体控制按键（锁屏 / 耳机线控 / 媒体键 / 通知栏 stop）
  useEffect(() => {
    if (!enabled || !supported) return;

    const mediaSession = navigator.mediaSession;

    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => handlersRef.current.onPlay()],
      ['pause', () => handlersRef.current.onPause()],
      [
        'stop',
        () => {
          const h = handlersRef.current;
          if (h.onStop) {
            h.onStop();
          } else {
            // 未传 onStop 时回退暂停，兼容旧调用
            h.onPause();
          }
        },
      ],
      ['previoustrack', () => handlersRef.current.onPrev()],
      ['nexttrack', () => handlersRef.current.onNext()],
      [
        'seekto',
        (details) => {
          if (
            details.seekTime === undefined ||
            !Number.isFinite(details.seekTime)
          ) {
            return;
          }
          if (details.fastSeek && handlersRef.current.onFastSeek) {
            handlersRef.current.onFastSeek(details.seekTime);
          } else {
            handlersRef.current.onSeek(details.seekTime);
          }
        },
      ],
      [
        'seekforward',
        (details) => {
          const offset = details?.seekOffset;
          if (
            typeof offset === 'number' &&
            Number.isFinite(offset) &&
            offset > 0
          ) {
            handlersRef.current.onSeek(currentTimeRef.current + offset);
          } else {
            handlersRef.current.onSeekForward();
          }
        },
      ],
      [
        'seekbackward',
        (details) => {
          const offset = details?.seekOffset;
          if (
            typeof offset === 'number' &&
            Number.isFinite(offset) &&
            offset > 0
          ) {
            handlersRef.current.onSeek(
              Math.max(0, currentTimeRef.current - offset),
            );
          } else {
            handlersRef.current.onSeekBackward();
          }
        },
      ],
    ];

    handlers.forEach(([action, handler]) => {
      try {
        mediaSession.setActionHandler(action, handler);
      } catch {
        warnActionOnce(action);
      }
    });

    return () => {
      handlers.forEach(([action]) => {
        try {
          mediaSession.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      });
    };
  }, [enabled, supported]);

  // 3. 播放 / 暂停状态（系统图标）
  useEffect(() => {
    if (!enabled || !supported) return;

    const state: MediaSessionPlaybackState = !currentSong
      ? 'none'
      : playing
        ? 'playing'
        : 'paused';

    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      /* ignore */
    }
  }, [enabled, supported, currentSong, playing]);

  // 4. 进度状态：用整秒变化触发，避免高频调用 setPositionState
  const syncTime = Math.floor(currentTime);

  useEffect(() => {
    if (!enabled || !supported) return;
    // 直播不设置 positionState
    if (isLive) return;
    if (!currentSong) return;
    if (!Number.isFinite(duration) || duration <= 0) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: playbackRate > 0 ? playbackRate : 1,
        position: Math.min(Math.max(0, syncTime), duration),
      });
    } catch {
      // 静默忽略异常（例如切歌瞬间 currentTime/duration 不一致）
    }
  }, [
    enabled,
    supported,
    currentSong,
    syncTime,
    duration,
    playbackRate,
    isLive,
  ]);

  // 5. 禁用 / 卸载清理
  useEffect(() => {
    if (!enabled || !supported) return;

    return () => {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {
        /* ignore */
      }
    };
  }, [enabled, supported]);
}
