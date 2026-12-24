import { useEffect, useRef } from 'react';

import type { SongItem } from '../../../types';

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
  return song?.album?.picUrl || undefined;
}

function getArtworkMime(url: string): string | undefined {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return undefined;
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
  onPrev,
  onNext,
  onSeek,
  onFastSeek,
  onSeekForward,
  onSeekBackward,
}: UseMediaSessionDeps) {
  const supported = isMediaSessionSupported();

  // 回调统一放 ref，action handler 只绑定一次，避免每次播放/切歌重绑
  const handlersRef = useRef({
    onPlay,
    onPause,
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

  // 1. 元数据（歌名 / 歌手 / 专辑 / 封面）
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
      const artworkUrl = getArtworkUrl(currentSong);
      const artwork = artworkUrl
        ? [
            {
              src: artworkUrl,
              sizes: '300x300',
              ...(getArtworkMime(artworkUrl)
                ? { type: getArtworkMime(artworkUrl) }
                : {}),
            },
          ]
        : [];

      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong?.name || '未知歌曲',
        artist: currentSong?.artist?.name || '未知歌手',
        album: currentSong?.album?.name || '未知专辑',
        artwork,
      });
    } catch (e) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[MediaSession] 更新媒体信息失败', e);
      }
    }
  }, [enabled, supported, currentSong]);

  // 2. 绑定系统媒体控制按键（锁屏 / 耳机线控 / 媒体键）
  useEffect(() => {
    if (!enabled || !supported) return;

    const mediaSession = navigator.mediaSession;

    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => handlersRef.current.onPlay()],
      ['pause', () => handlersRef.current.onPause()],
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
