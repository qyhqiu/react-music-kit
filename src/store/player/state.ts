import type { PlayerState } from './types';

/** Store 初始状态（纯数据，无副作用）；物理态见 store/physical/state.ts */
export const initialPlayerState: PlayerState = {
  // 意图态
  isPlaying: false,
  playMode: 'single',
  currentPlayingSongId: null,
  playList: [],
  shuffleOrder: [],
  shuffleIndex: -1,
  pendingNextShuffleOrder: null,

  // 音量（持久化的用户设置，运行期与 audio 双向同步）
  volume: 0.3,
};
