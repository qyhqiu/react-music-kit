import { useEffect, useRef, type RefObject } from 'react';

import type {
  PlayerEvent,
  PlayerHistoryConfig,
  SongItem,
} from '../../../types';

// 有效播放口径：业界通用 30s（Spotify / Apple Music / YouTube 流计数标准）
const DEFAULT_MIN_PLAY_MS = 30_000;
const DEFAULT_MIN_PLAY_RATIO = 0.3;
// 单次时间增量超过该值视为 seek（不计入累计播放时长）
const SEEK_DELTA_THRESHOLD_MS = 1500;

/** 代码内部依赖：由 useAudioPlayer 注入（播放状态） */
export interface UsePlayedEventDeps {
  currentSong: SongItem | null;
  playing: boolean;
  isReady: boolean;
  isLive: boolean;
  /** 秒 */
  currentTime: number;
  /** 秒 */
  duration: number;
  isSwitchingSrcRef?: RefObject<boolean>;
  emit: (event: PlayerEvent) => void;
}

/**
 * 有效播放判定 → 达标后 emit 'played' 事件（供 useHistory 等消费）。
 * @param config 业务配置（来自 behaviors.history；默认 30s / 0.3，二者取较小值）
 * @param deps 播放状态（由 useAudioPlayer 注入）
 */
export function usePlayedEvent(
  config: PlayerHistoryConfig = {},
  {
    currentSong,
    playing,
    isReady,
    isLive,
    currentTime,
    duration,
    isSwitchingSrcRef,
    emit,
  }: UsePlayedEventDeps,
) {
  const {
    minPlayMs = DEFAULT_MIN_PLAY_MS,
    minPlayRatio = DEFAULT_MIN_PLAY_RATIO,
  } = config;

  const songId = currentSong?.id ?? null;

  const trackedSongIdRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef(0);
  const prevTimeRef = useRef<number | null>(null);
  const emittedRef = useRef(false);

  const emitRef = useRef(emit);
  emitRef.current = emit;

  useEffect(() => {
    // 切歌：重置本次播放累计
    if (trackedSongIdRef.current !== songId) {
      trackedSongIdRef.current = songId;
      accumulatedMsRef.current = 0;
      prevTimeRef.current = null;
      emittedRef.current = false;
    }

    if (!currentSong || !songId) return;
    if (!playing || !isReady || isLive) {
      // 暂停/未就绪/直播期间不累计，并断开增量基线
      prevTimeRef.current = null;
      return;
    }
    if (isSwitchingSrcRef?.current) {
      prevTimeRef.current = null;
      return;
    }

    // 当前进度（秒 → ms）
    const nowMs = currentTime * 1000;

    if (prevTimeRef.current === null) {
      prevTimeRef.current = nowMs;
      return;
    }

    const deltaMs = nowMs - prevTimeRef.current;
    prevTimeRef.current = nowMs;

    // 倒退 / 大跨度跳变（seek）：不计入累计
    if (deltaMs <= 0 || deltaMs > SEEK_DELTA_THRESHOLD_MS) {
      return;
    }

    accumulatedMsRef.current += deltaMs;

    if (emittedRef.current) return;

    const durationMs =
      Number.isFinite(duration) && duration > 0 ? duration * 1000 : Infinity;
    const thresholdMs = Math.min(
      minPlayMs,
      Number.isFinite(durationMs) ? durationMs * minPlayRatio : minPlayMs,
    );

    if (accumulatedMsRef.current >= thresholdMs) {
      emittedRef.current = true;
      emitRef.current({
        type: 'played',
        song: currentSong,
        playedMs: Math.round(accumulatedMsRef.current),
        thresholdMs: Math.round(thresholdMs),
      });
    }
  }, [
    currentSong,
    songId,
    playing,
    isReady,
    isLive,
    currentTime,
    duration,
    isSwitchingSrcRef,
    minPlayMs,
    minPlayRatio,
  ]);
}
