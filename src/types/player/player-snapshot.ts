import type { PlayMode } from '../playMode';
import type { SongItem } from '../song';

/**
 * 播放器状态快照（进度记忆 / 恢复上次播放 / 跨端同步用）。
 * ⚠️ 持久化、存储 key、何时保存、账号隔离均由业务负责——kit 只提供原子读写
 * （useAudioPlayer 的 getSnapshot / restoreSnapshot）。
 */
export interface PlayerSnapshot {
  playList: SongItem[];
  currentSongId: number | null;
  playMode: PlayMode;
  /** 当前播放进度（秒） */
  currentTime: number;
  /**
   * 歌曲总时长（秒，有限值；直播为 0）。
   * 恢复时音频 duration 尚未读取（网络慢）的兜底：restoreSnapshot 会
   * 预写入 physical store，UI（进度条缓冲比 / 时间展示）立即可用，
   * 音频真实时长到达后自动覆盖。
   */
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  /** 变速是否保持音调（用户偏好，与 volume / muted / playbackRate 同类） */
  preservesPitch: boolean;
  /** 随机播放洗牌队列（可选，随机模式下恢复完整播放顺序用） */
  shuffleOrder?: number[];
  /** 当前歌曲在洗牌队列中的位置（可选） */
  shuffleIndex?: number;
}

/**
 * restoreSnapshot 选项。
 * 恢复快照 = 恢复进度 + 尝试续播（与 kit「seek 即播放」语义对齐，
 * 续播由播放器的 `autoPlay` prop 决定——不需要业务在恢复时判断）。
 */
export interface RestoreSnapshotOptions {
  /** 是否恢复播放进度（currentTime），默认 true；false 时仅恢复列表/歌曲/模式/音量等 */
  restoreTime?: boolean;
}
