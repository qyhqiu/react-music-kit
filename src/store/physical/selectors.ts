import type { BufferedRange } from '../../types';
import { memoizedSelector } from '../utils/memoizedSelector';
import type { PhysicalState } from './types';

// ===================== 直接字段 =====================
export const selectPlaying = (state: PhysicalState) => state.playing;
export const selectIsReady = (state: PhysicalState) => state.isReady;
export const selectDuration = (state: PhysicalState) => state.duration;
export const selectPlaybackRate = (state: PhysicalState) => state.playbackRate;
export const selectAudioEl = (state: PhysicalState) => state.audioEl;
export const selectBuffering = (state: PhysicalState) => state.buffering;
export const selectBuffered = (state: PhysicalState) => state.buffered;
export const selectEnded = (state: PhysicalState) => state.ended;
export const selectIsLive = (state: PhysicalState) => state.isLive;
export const selectSeeking = (state: PhysicalState) => state.seeking;
export const selectMuted = (state: PhysicalState) => state.muted;
export const selectPreservesPitch = (state: PhysicalState) =>
  state.preservesPitch;

// ===================== 派生状态（引用缓存 memo） =====================

/** 派生：当前缓冲区的结束时间（秒），用于取最大值 */
export const selectBufferedEnd = memoizedSelector<
  PhysicalState,
  [BufferedRange[]],
  number
>(
  (state) => [state.buffered],
  (buffered) => {
    if (!buffered.length) return 0;
    // 通常取最后一个区间的 end 作为总缓冲进度
    return buffered[buffered.length - 1].end;
  },
);

/** 派生：缓冲百分比 (0~100)，需要结合 duration */
export const selectBufferedPercent = memoizedSelector<
  PhysicalState,
  [BufferedRange[], number],
  number
>(
  (state) => [state.buffered, state.duration],
  (buffered, duration) => {
    if (!buffered.length || !duration) return 0;
    const { end } = buffered[buffered.length - 1];
    return Math.min((end / duration) * 100, 100);
  },
);

/** 派生：是否已有缓冲数据 */
export const selectHasBuffered = memoizedSelector<
  PhysicalState,
  [BufferedRange[]],
  boolean
>(
  (state) => [state.buffered],
  (buffered) => buffered.length > 0,
);
