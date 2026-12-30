import type { MediaErrorCategory, MediaErrorReason } from './media-basic';

/** 底层媒体离散生命周期事件（不含高频 timeupdate / progress） */
export type MediaEvent =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'ended' }
  | { type: 'waiting' }
  | { type: 'playing' }
  | { type: 'seeking' }
  | { type: 'seeked'; currentTime: number }
  | { type: 'canplay' }
  | { type: 'emptied' }
  | {
      type: 'durationchange';
      duration: number;
      isLive: boolean;
    }
  | {
      type: 'volumechange';
      volume: number;
      muted: boolean;
    }
  | {
      type: 'ratechange';
      playbackRate: number;
    }
  | {
      type: 'srcchange';
      src: string;
      prevSrc: string;
    }
  | {
      type: 'error';
      code: MediaErrorReason;
      /** 错误分类（按类别分支处理，无需解析具体 code） */
      category: MediaErrorCategory;
      /** 是否可通过重试 / 换源恢复 */
      recoverable: boolean;
      message: string;
    };
