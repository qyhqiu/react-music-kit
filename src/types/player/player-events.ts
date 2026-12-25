import type { MediaErrorReason, MediaEvent } from '../media';
import type { PlayModeConfig } from '../playMode';
import type { SongItem } from '../song';

/** 播放生命周期事件 */
export type PlayerEvent =
  | { type: 'play'; song: SongItem | null }
  | { type: 'pause'; song: SongItem | null }
  | { type: 'ended'; song: SongItem | null }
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
    };
