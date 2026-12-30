import type { SongItem } from '../../types';
import type { PlayerState } from './types';

// ===================== 意图态 / 音量 =====================
export const selectPlayList = (state: PlayerState) => state.playList;
export const selectIsPlaying = (state: PlayerState) => state.isPlaying;
export const selectPlayMode = (state: PlayerState) => state.playMode;
/** 随机播放洗牌队列（songId 顺序；非 random 模式为空数组）。直接返回 state 引用，仅在洗牌动作时更新 */
export const selectShuffleOrder = (state: PlayerState) => state.shuffleOrder;
export const selectCurrentPlayingSongId = (state: PlayerState) =>
  state.currentPlayingSongId;
export const selectVolume = (state: PlayerState) => state.volume;

// ===================== 派生状态（引用缓存 memo） =====================

/** 派生：currentSong = playList 中 id 匹配的歌曲（WeakMap 缓存） */
const currentSongCache = new WeakMap<
  SongItem[],
  Map<number | null, SongItem | null>
>();

export const selectCurrentSong = (state: PlayerState): SongItem | null => {
  const { playList, currentPlayingSongId } = state;

  let map = currentSongCache.get(playList);
  if (!map) {
    map = new Map();
    currentSongCache.set(playList, map);
  }

  if (map.has(currentPlayingSongId)) {
    return map.get(currentPlayingSongId) ?? null;
  }

  const result =
    playList.find((song) => song.id === currentPlayingSongId) ?? null;
  map.set(currentPlayingSongId, result);
  return result;
};
