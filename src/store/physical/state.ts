import type { PhysicalState } from './types';

/** 物理态初始值（纯数据，无副作用） */
export const initialPhysicalState: PhysicalState = {
  audioEl: null,
  playing: false,
  duration: 0,
  playbackRate: 1,
  isReady: false,

  buffering: false,
  buffered: [],
  ended: false,
  isLive: false,
  seeking: false,
  muted: false,
  preservesPitch: true,
};
