import { useCallback, useEffect, useRef } from 'react';

import { PlayModeConfig, playModeMap } from '../../../constants/playMode';
import type {
  MediaEvent,
  PlayMode,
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
 * - 命令式：seek / error 由外部调用 emit 触发；
 * - 底层离散媒体事件包装为 media 合并进 onEvent（不单独透传，避免 API 冗余）。
 */
export function usePlayerEvents(deps: UsePlayerEventsDeps) {
  const handlersRef = useRef(deps);

  // 每次 render 后同步最新回调，确保事件触发时拿到最新闭包
  useEffect(() => {
    handlersRef.current = deps;
  });

  const emit = useCallback((event: PlayerEvent) => {
    const h = handlersRef.current;

    h.onEvent?.(event);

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
      case 'modeChange':
        const currentMode = event.mode;
        h.onModeChange?.(currentMode, event.prevMode);
        break;
      case 'error':
      case 'media':
        // error 走统一 onEvent（底层 onError 不向业务透传）
        break;
    }
  }, []);

  /**
   * 底层媒体事件合并（统一进 onEvent，不单独透传）：
   * - error 映射为上层 error 事件（业务统一从 onEvent 获取）；
   * - play/pause/ended 已由状态生成，不再转发，避免重复；
   * - 其他离散媒体事件包装为 { type: 'media' } 发到 onEvent。
   */
  const handleMediaEvent = useCallback(
    (event: MediaEvent) => {
      const h = handlersRef.current;

      if (event.type === 'error') {
        emit({
          type: 'error',
          code: event.code,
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

      emit({
        type: 'media',
        event,
        song: h.currentSong,
      });
    },
    [emit],
  );

  const prevPlayingRef = useRef(deps.playing);
  const prevEndedRef = useRef(deps.ended);
  const prevSongRef = useRef(deps.currentSong);
  const prevModeRef = useRef(deps.playMode);

  const { playing, ended, currentSong, playMode } = deps;

  // play / pause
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

  // ended
  useEffect(() => {
    const prev = prevEndedRef.current;
    prevEndedRef.current = ended;
    if (!prev && ended) {
      emit({ type: 'ended', song: currentSong });
    }
  }, [ended, currentSong, emit]);

  // songChange（按 id 比较，避免 playList 引用变化误触发）
  useEffect(() => {
    const prev = prevSongRef.current;
    prevSongRef.current = currentSong;
    if (prev?.id === currentSong?.id) return;
    emit({ type: 'songChange', song: currentSong, prevSong: prev });
  }, [currentSong, emit]);

  // modeChange
  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = playMode;
    if (prev === playMode) return;
    const currentMode = playModeMap[playMode];
    emit({
      type: 'modeChange',
      mode: currentMode,
      prevMode: playModeMap[prev],
    });
  }, [playMode, emit]);

  return {
    emit,
    handleMediaEvent,
  };
}
