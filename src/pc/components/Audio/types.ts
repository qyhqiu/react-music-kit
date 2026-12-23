import React from 'react';

import type {
  BufferedRange,
  IAudioPlayerProps,
  IAudioPlayerReturnProps,
} from '../../../types';
import { AudioStore } from './utils/audioStore';

export type AudioType = 'progress' | 'controls' | 'icon' | 'none';

export interface AudioProps extends Omit<IAudioPlayerProps, 'src'> {
  /** 音频地址，映射到 useAudio 的 src */
  src: string;
  /** 展示形式，默认 "progress" */
  type?: AudioType;
  className?: string;
  style?: React.CSSProperties;

  children?: React.ReactNode;

  /** 播放结束时触发（常用于自动切歌、播放完成埋点等） */
  onEnded?: () => void;
}
export interface AudioStoreState {
  currentTime: number;
  buffered: BufferedRange[];
  seeking: boolean;
  buffering: boolean;
  seekable: BufferedRange[];
}

export interface AudioContextValue extends Omit<
  IAudioPlayerReturnProps,
  | 'internalRefs' // 内部联动 Ref（如切歌锁），仅限引擎层使用，不对外暴露，防止业务侧篡改
  | 'currentTime' // 高频状态：播放进度（毫秒级/秒级更新），已抽离至独立 Store，改用 useAudioSelector 订阅
  | 'buffered' // 高频状态：缓冲进度数组，已抽离至独立 Store
  | 'seekable' // 高频状态：缓冲进度数组
  | 'seeking' // 高频状态：拖拽状态，已抽离至独立 Store
  | 'buffering' // 高频状态：缓冲中状态（网络卡顿时极易频繁切换），已抽离至独立 Store
  | 'paused' // 派生状态：等价于 !playing，为避免 API 冗余直接剔除，业务侧使用 !playing 即可
> {
  store: AudioStore;
  type: AudioType;
  src: string;
}
