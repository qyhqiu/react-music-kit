import type { MediaErrorReason, MediaEvent } from '../media';
import type { PlayModeConfig } from '../playMode';
import type { SongItem } from '../song';

/** 播放生命周期事件 */
export type PlayerEvent =
  | { type: 'play'; song: SongItem | null }
  | { type: 'pause'; song: SongItem | null }
  | {
      // 媒体结束：用于自动切歌 / ended 统计
      type: 'ended';
      song: SongItem | null;
    }
  | {
      type: 'error';
      code: MediaErrorReason;
      message: string;
      song: SongItem | null;
    }
  | { type: 'seek'; time: number; song: SongItem | null }
  | {
      type: 'songChange';
      song: SongItem | null;
      prevSong: SongItem | null;
    }
  | {
      type: 'modeChange';
      mode: PlayModeConfig;
      prevMode: PlayModeConfig;
    }
  | {
      /**
       * 底层媒体离散事件（不含高频 timeupdate/progress）。
       * 不包含 play/pause/ended（已由上层状态生成），error 会映射为顶层 error。
       */
      type: 'media';
      event: MediaEvent;
      song: SongItem | null;
    }
  | {
      /** 开始加载（取链、缓存命中、重试循环入口） */
      type: 'loading';
      song: SongItem | null;
    }
  | {
      /** 一次尝试失败，即将发起第 attempt 次重试（1-based） */
      type: 'retry';
      song: SongItem | null;
      attempt: number;
      error: unknown;
    }
  | {
      /** 已获取到可播放 URL（含缓存/预加载命中） */
      type: 'loaded';
      song: SongItem | null;
      url: string;
    }
  | {
      // 有效播放达标：用于历史/最近播放/推荐统计
      type: 'played';
      song: SongItem;
      /** 本次累计有效播放时长（ms） */
      playedMs: number;
      /** 达标阈值（ms） */
      thresholdMs: number;
    };
