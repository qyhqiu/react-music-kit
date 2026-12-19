import type { PlaybackTimeState } from './types';

export const selectPlaybackTimeMs = (state: PlaybackTimeState) =>
  state.currentTimeMs;

/** 派生：秒值（用于普通进度条，避免使用方手动除 1000） */
export const selectPlaybackTimeSeconds = (state: PlaybackTimeState) =>
  state.currentTimeMs / 1000;
