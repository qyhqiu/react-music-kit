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
