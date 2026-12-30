import type { IPlaylistActions, SongItem } from '../../types';
import type { PlayMode } from '../../types/playMode';

// ===================== 状态分层 =====================

/**
 * 意图态（Intent）—— 用户"想"让音频处于什么状态。
 * 同步、即时，由 UI 逻辑写入；useAudioPlayer 监听并据此执行物理操作。
 * ⚠️ Store 内部绝不调用 audio.play()，只更新此层。
 */
export interface IntentState {
  isPlaying: boolean;
  playMode: PlayMode;
  currentPlayingSongId: number | null;
  playList: SongItem[];
  /** 随机播放洗牌队列（歌曲 id） */
  shuffleOrder: number[];
  /** 当前歌曲在 shuffleOrder 中的位置 */
  shuffleIndex: number;
  /**
   * 预生成的下一轮洗牌顺序（仅供 peek/next 在队尾共享，避免两次随机不一致）。
   * 不持久化；列表变更后通过校验自动失效。
   */
  pendingNextShuffleOrder: number[] | null;
}

/**
 * 播放器主状态 = 意图态 + 音量（持久化的用户设置）。
 *
 * ⚠️ 物理态（playing / duration / buffering / audioEl …）已拆分到
 *    [physical store](../physical/index.ts)（非持久化，与 time store 同构）：
 *    物理态随媒体事件高频变化，留在 persist store 里会让每次 set 都序列化落盘。
 */
export interface PlayerState extends IntentState {
  /** 音量（0~1）：用户设置，持久化；运行期与 audio 双向同步 */
  volume: number;
}

// ===================== 动作分层 =====================

/** 意图态 setters + 音量设置 */
export interface IntentActions {
  setIsPlaying: (isPlaying: boolean) => void;
  setPlayMode: (playMode: PlayMode) => void;
  setCurrentPlayingSongId: (currentPlayingSongId: number | null) => void;
  /** 写音量（持久化；由 useAudioPlayer 的 useVolumeSync 在 audio → store 方向调用） */
  setVolume: (volume: number) => void;

  /**
   * 按洗牌队列前进/后退，返回目标歌曲 id。
   * 到达队尾时会重新洗牌开启新一轮。
   */
  nextShuffleSongId: (offset: 1 | -1) => number | null;

  /**
   * 恢复洗牌队列（快照恢复用；order 需完整覆盖当前列表，否则忽略——
   * 此时 setPlayMode 已生成合法队列）。
   */
  restoreShuffle: (order: number[], index: number) => void;

  /** 重新生成洗牌队列 */
  regenerateShuffleOrder: (currentSongId?: number | null) => void;

  /** 只读预测洗牌下一首，不推进 shuffleIndex（供预加载使用） */
  peekShuffleSongId: (offset: 1 | -1) => number | null;
}

/** Store 全量动作 */
export interface PlayerActions extends IntentActions, IPlaylistActions {}

/**
 * Store 完整类型。
 * 业务可写的意图态/音量
 * 物理态已拆分到独立的 physical store（非持久化），
 * 物理态同步通道（batchUpdate / reset）在独立的 physical store。
 */
export type PlayerStore = PlayerState & PlayerActions;

// ===================== 持久化类型 =====================

/** 仅持久化业务状态与音量（物理态在独立的非持久化 store，不落盘） */
export interface PersistedState {
  playList: SongItem[];
  currentPlayingSongId: number | null;
  playMode: PlayMode;
  volume: number;
}
