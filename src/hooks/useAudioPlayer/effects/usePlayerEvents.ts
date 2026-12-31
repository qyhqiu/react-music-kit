import { useCallback, useEffect, useRef } from 'react';

import { playModeMap } from '../../../constants/playMode';
import type {
  MediaEvent,
  PlayMode,
  PlayModeConfig,
  PlayerEvent,
  SongItem,
} from '../../../types';

export interface UsePlayerEventsDeps {
  playing: boolean;
  ended: boolean;
  currentSong: SongItem | null;
  playMode: PlayMode;

  /** 上层统一业务事件（包含底层离散媒体事件的 media 包装） */
  onEvent?: (event: PlayerEvent) => void;

  /** 快捷回调，内部同样会触发 onEvent */
  onPlay?: (song: SongItem | null) => void;
  onPause?: (song: SongItem | null) => void;
  onEnded?: (song: SongItem | null) => void;
  onSeek?: (time: number, song: SongItem | null) => void;
  onSongChange?: (song: SongItem | null, prevSong: SongItem | null) => void;
  onModeChange?: (mode: PlayModeConfig, prevMode: PlayModeConfig) => void;
}

/**
 * 统一播放生命周期事件分发：
 * - 状态驱动：play / pause / ended / songChange / modeChange；
 * - 命令式：seek / error / loading / retry / loaded 由外部调用 emit 触发；
 * - 底层离散媒体事件包装为 media 合并进 onEvent。
 */
export function usePlayerEvents(deps: UsePlayerEventsDeps) {
  const handlersRef = useRef(deps);

  // 每次 render 后同步最新回调，确保事件触发时拿到最新闭包
  useEffect(() => {
    handlersRef.current = deps;
  });

  const emit = useCallback((event: PlayerEvent) => {
    const h = handlersRef.current;

    try {
      h.onEvent?.(event);
    } catch (e) {
      console.error('[usePlayerEvents] onEvent error', e);
    }

    switch (event.type) {
      case 'play':
        h.onPlay?.(event.song);
        break;
      case 'pause':
        h.onPause?.(event.song);
        break;
      case 'ended':
        h.onEnded?.(event.song);
        break;
      case 'seek':
        h.onSeek?.(event.time, event.song);
        break;
      case 'songChange':
        h.onSongChange?.(event.song, event.prevSong);
        break;
      case 'modeChange': {
        h.onModeChange?.(event.mode, event.prevMode);
        break;
      }
      case 'error':
      case 'media':
      case 'loading':
      case 'retry':
      case 'loaded':
        // 统一通过 onEvent 消费，无额外快捷回调
        break;
    }
  }, []);

  const handleMediaEvent = useCallback(
    (event: MediaEvent) => {
      const h = handlersRef.current;

      if (event.type === 'error') {
        emit({
          type: 'error',
          code: event.code,
          category: event.category,
          recoverable: event.recoverable,
          message: event.message,
          song: h.currentSong,
        });
        return;
      }

      if (
        event.type === 'play' ||
        event.type === 'pause' ||
        event.type === 'ended'
      ) {
        return;
      }

      // 语义化事件：常见媒体状态提升为顶层事件，业务无需解析 media 包装；
      // emptied / srcchange 等低频内部事件保留在 media 兜底中
      switch (event.type) {
        case 'waiting':
          emit({ type: 'buffering', song: h.currentSong });
          return;
        case 'playing':
          emit({ type: 'bufferingEnd', song: h.currentSong });
          return;
        case 'autoPlayBlocked':
          emit({ type: 'autoPlayBlocked', song: h.currentSong });
          return;
        case 'canplay':
          emit({ type: 'ready', song: h.currentSong });
          return;
        case 'seeking':
          emit({ type: 'seeking', song: h.currentSong });
          return;
        case 'seeked':
          emit({
            type: 'seeked',
            currentTime: event.currentTime,
            song: h.currentSong,
          });
          return;
        case 'ratechange':
          emit({
            type: 'rateChange',
            playbackRate: event.playbackRate,
            song: h.currentSong,
          });
          return;
        case 'volumechange':
          emit({
            type: 'volumeChange',
            volume: event.volume,
            muted: event.muted,
            song: h.currentSong,
          });
          return;
        case 'durationchange':
          emit({
            type: 'durationChange',
            duration: event.duration,
            isLive: event.isLive,
            song: h.currentSong,
          });
          return;
        case 'emptied':
        case 'srcchange':
        default:
          emit({ type: 'media', event, song: h.currentSong });
          return;
      }
    },
    [emit],
  );

  const prevPlayingRef = useRef(deps.playing);
  const prevEndedRef = useRef(deps.ended);
  const prevSongRef = useRef(deps.currentSong);
  const prevModeRef = useRef(deps.playMode);

  const { playing, ended, currentSong, playMode } = deps;

  useEffect(() => {
    const prev = prevPlayingRef.current;
    prevPlayingRef.current = playing;
    if (prev === playing) return;

    if (playing) {
      emit({ type: 'play', song: currentSong });
    } else if (!ended) {
      emit({ type: 'pause', song: currentSong });
    }
  }, [playing, ended, currentSong, emit]);

  useEffect(() => {
    const prev = prevEndedRef.current;
    prevEndedRef.current = ended;
    if (!prev && ended) {
      emit({ type: 'ended', song: currentSong });
    }
  }, [ended, currentSong, emit]);

  useEffect(() => {
    const prev = prevSongRef.current;
    prevSongRef.current = currentSong;
    if (prev?.id === currentSong?.id) return;
    emit({ type: 'songChange', song: currentSong, prevSong: prev });
  }, [currentSong, emit]);

  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = playMode;
    if (prev === playMode) return;

    emit({
      type: 'modeChange',
      mode: playModeMap[playMode],
      prevMode: playModeMap[prev],
    });
  }, [playMode, emit]);

  return {
    emit,
    handleMediaEvent,
  };
}
