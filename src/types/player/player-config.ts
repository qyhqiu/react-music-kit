import type { IAudioConfig } from '../audio';
import type { PlayModeConfig } from '../playMode';
import type { PlayUrlService, SongItem } from '../song';
import { PlayerEvent } from './player-events';

/** 上层业务播放器的配置 = 底层配置（除 src）+ 业务配置 */
export interface IPlayerConfig extends Omit<IAudioConfig, 'src'> {
  /** 获取播放地址的服务函数 */
  service: PlayUrlService;
  /** 是否启用屏幕唤醒锁（播放时申请，暂停/后台释放） */
  enableWakeLock?: boolean;
  /** 是否启用 Media Session（锁屏 / 通知栏 / 耳机线控控制），默认 false */
  enableMediaSession?: boolean;
  /** 是否启用网络恢复（断网/源过期自动刷新续播），默认 true */
  enableNetworkRecovery?: boolean;
  /** 系统音频打断处理，默认 true */
  enableAudioInterruption?: boolean;
  /** 系统打断结束后是否自动恢复播放，默认 false */
  resumeOnInterruptionEnd?: boolean;

  loadRetry?: {
    /** 失败后最大重试次数，默认 3（最多重试 3 次） */
    maxRetries?: number;
    /** 首次重试延迟（毫秒），之后指数退避，默认 1000 */
    delayMs?: number;
  };

  defaultPlayList?: SongItem[];
  /** 快进/快退时间间隔（秒），默认 15 */
  timeScale?: number;
  /** 播放器实例 ID，多实例隔离用；不传时复用 audioId 或默认实例 */
  audioId?: string;

  /** 最终加载失败回调 */
  onLoadError?: (song: SongItem, error: unknown, attempts: number) => void;

  /** 统一播放生命周期事件（埋点、统计、业务联动） */
  onEvent?: (event: PlayerEvent) => void;

  /** 快捷回调：内部同样会触发 onEvent */
  onPlay?: (song: SongItem | null) => void;
  onPause?: (song: SongItem | null) => void;
  onEnded?: (song: SongItem | null) => void;
  onSeek?: (time: number, song: SongItem | null) => void;
  onSongChange?: (song: SongItem | null, prevSong: SongItem | null) => void;
  onModeChange?: (mode: PlayModeConfig, prevMode: PlayModeConfig) => void;
}
