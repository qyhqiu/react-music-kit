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
  volume: number;
  muted: boolean;
  playbackRate: number;
  /** 随机播放洗牌队列（可选，随机模式下恢复完整播放顺序用） */
  shuffleOrder?: number[];
  /** 当前歌曲在洗牌队列中的位置（可选） */
  shuffleIndex?: number;
}

/** restoreSnapshot 选项 */
export interface RestoreSnapshotOptions {
  /** 恢复后是否自动播放，默认 false */
  autoPlay?: boolean;
  /** 是否恢复播放进度（currentTime），默认 true */
  restoreTime?: boolean;
}
