import type {
  MediaErrorCategory,
  MediaErrorReason,
  MediaEvent,
} from '../media';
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
      /** 错误分类（network/source/decode/aborted/unknown，按类别分支处理，无需解析具体 code） */
      category: MediaErrorCategory;
      /** 是否可通过重试 / 换源恢复 */
      recoverable: boolean;
      message: string;
      song: SongItem | null;
    }
  | { type: 'seek'; time: number; song: SongItem | null }
  | {
      /**
       * 自动续播被浏览器自动播放策略拦截（无用户手势的 play() 被拒）：
       * 意图已回退为暂停、进度已恢复——业务可提示用户「点击播放继续」
       * （埋点/提示统一经 onEvent 监听本事件，restoreSnapshot 无额外回调）。
       */
      type: 'autoPlayBlocked';
      song: SongItem | null;
    }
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
       * 底层媒体离散事件兜底（语义事件之外的原始事件，如 emptied / srcchange）。
       * 常见媒体状态已提升为顶层语义事件（buffering / bufferingEnd / ready /
       * seeking / seeked / rateChange / volumeChange / durationChange），
       * 业务一般无需解析此包装。
       */
      type: 'media';
      event: MediaEvent;
      song: SongItem | null;
    }
  | {
      /** 开始缓冲（底层 waiting） */
      type: 'buffering';
      song: SongItem | null;
    }
  | {
      /** 缓冲结束、真实出声（底层 playing） */
      type: 'bufferingEnd';
      song: SongItem | null;
    }
  | {
      /** 首帧可播（底层 canplay） */
      type: 'ready';
      song: SongItem | null;
    }
  | {
      /** 开始 seek（底层 seeking） */
      type: 'seeking';
      song: SongItem | null;
    }
  | {
      /** seek 完成（底层 seeked） */
      type: 'seeked';
      currentTime: number;
      song: SongItem | null;
    }
  | {
      /** 倍速变化（底层 ratechange） */
      type: 'rateChange';
      playbackRate: number;
      song: SongItem | null;
    }
  | {
      /** 音量 / 静音变化（底层 volumechange） */
      type: 'volumeChange';
      volume: number;
      muted: boolean;
      song: SongItem | null;
    }
  | {
      /** 时长 / 直播状态变化（底层 durationchange） */
      type: 'durationChange';
      duration: number;
      isLive: boolean;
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
