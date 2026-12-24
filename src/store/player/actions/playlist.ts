import type { StateCreator } from 'zustand';
import type { IPlaylistActions, SongItem } from '../../../types';
import { syncShuffleAfterListChange } from '../shuffle';
import type { PlayerStore } from '../types';

/** 合并去重：新增歌曲按 id 去重，引用不变则返回原数组 */
const mergePlayList = (
  currentList: SongItem[],
  newSongs: SongItem[],
): SongItem[] => {
  if (!newSongs.length) return currentList;
  const songMap = new Map<number, SongItem>();
  currentList.forEach((song) => songMap.set(song.id, song));
  newSongs.forEach((song) => {
    if (!songMap.has(song.id)) songMap.set(song.id, song);
  });
  if (songMap.size === currentList.length) return currentList;
  return Array.from(songMap.values());
};

export const createPlaylistActions: StateCreator<
  PlayerStore,
  [],
  [],
  IPlaylistActions
> = (set) => ({
  /**
   * 播放单曲（通常由点击列表的某首歌触发）
   * 逻辑：若不在列表中则加入，切换目标 ID，并强制将意图设为播放。
   * 注意：此方法不会发起接口请求或操作 DOM，useAudioPlayer 监听到 currentSong 变化后会自动接管资源加载和播放。
   */
  switchToPlaylistSong: (song) =>
    set((state) => {
      const exists = state.playList.some((item) => item.id === song.id);
      const playList = exists ? state.playList : [...state.playList, song];

      let shuffleOrder = state.shuffleOrder;
      let shuffleIndex = state.shuffleIndex;

      if (state.playMode === 'random') {
        const synced = syncShuffleAfterListChange(
          state.shuffleOrder,
          state.shuffleIndex,
          playList,
          song.id,
        );
        shuffleOrder = synced.shuffleOrder;
        shuffleIndex = synced.shuffleIndex;
      }

      return {
        playList,
        currentPlayingSongId: song.id,
        isPlaying: true,
        shuffleOrder,
        shuffleIndex,
      };
    }),
  /**
   * 移除单曲
   * 逻辑：如果移除的是当前歌曲，自动切换到下一首（或上一首/停止）。
   */
  removeFromPlaylist: (id) =>
    set((state) => {
      const index = state.playList.findIndex((item) => item.id === id);
      if (index < 0) return state;

      const playList = state.playList.filter((item) => item.id !== id);
      let currentPlayingSongId = state.currentPlayingSongId;

      if (id === currentPlayingSongId) {
        if (state.playMode === 'random') {
          // 优先从洗牌队列取下一首
          const filteredOrder = state.shuffleOrder.filter((x) => x !== id);
          const nextId =
            filteredOrder[state.shuffleIndex % filteredOrder.length] ??
            filteredOrder[0] ??
            null;

          currentPlayingSongId = nextId;
        } else {
          currentPlayingSongId = playList.length
            ? playList[index % playList.length].id
            : null;
        }

        if (!currentPlayingSongId) {
          return {
            playList,
            currentPlayingSongId: null,
            isPlaying: false,
            shuffleOrder: [],
            shuffleIndex: -1,
          };
        }
      }

      if (state.playMode === 'random') {
        const synced = syncShuffleAfterListChange(
          state.shuffleOrder.filter((x) => x !== id),
          state.shuffleIndex,
          playList,
          currentPlayingSongId,
        );
        return {
          playList,
          currentPlayingSongId,
          shuffleOrder: synced.shuffleOrder,
          shuffleIndex: synced.shuffleIndex,
        };
      }

      return { playList, currentPlayingSongId };
    }),
  /**
   * 清空播放列表
   * 逻辑：同时清理当前歌曲和播放意图
   */
  clearPlaylist: () =>
    set({
      playList: [],
      currentPlayingSongId: null,
      isPlaying: false,
      shuffleOrder: [],
      shuffleIndex: -1,
    }),
  /**
   * 仅向播放列表追加歌曲（不改变播放意图）
   * 用于首次初始化列表、或用户点击“添加歌曲到播放列表”场景
   */
  addToPlaylist: (songs) =>
    set((state) => {
      const playList = mergePlayList(state.playList, songs);
      if (playList === state.playList) return state;

      const hasValidCurrent =
        state.currentPlayingSongId != null &&
        playList.some((song) => song.id === state.currentPlayingSongId);

      const currentPlayingSongId = hasValidCurrent
        ? state.currentPlayingSongId
        : (playList[0]?.id ?? null);

      let shuffleOrder = state.shuffleOrder;
      let shuffleIndex = state.shuffleIndex;

      if (state.playMode === 'random') {
        const synced = syncShuffleAfterListChange(
          state.shuffleOrder,
          state.shuffleIndex,
          playList,
          currentPlayingSongId,
        );
        shuffleOrder = synced.shuffleOrder;
        shuffleIndex = synced.shuffleIndex;
      }

      return { playList, currentPlayingSongId, shuffleOrder, shuffleIndex };
    }),
  /**
   * 播放全部（点击“播放全部”按钮）
   * 逻辑：
   * 1. 将列表合并进播放列表
   * 2. 将当前播放目标 ID 设为新列表的第 1 首
   * 3. 将意图设为播放
   */
  addSongsAndPlay: (songs) =>
    set((state) => {
      if (!songs.length) return state;
      const playList = mergePlayList(state.playList, songs);
      const isListChanged = playList !== state.playList;
      const targetId = songs[0].id;

      let shuffleOrder = state.shuffleOrder;
      let shuffleIndex = state.shuffleIndex;

      if (state.playMode === 'random') {
        const synced = syncShuffleAfterListChange(
          state.shuffleOrder,
          state.shuffleIndex,
          playList,
          targetId,
        );
        shuffleOrder = synced.shuffleOrder;
        shuffleIndex = synced.shuffleIndex;
      }

      return {
        ...(isListChanged ? { playList } : {}),
        currentPlayingSongId: targetId,
        isPlaying: true,
        shuffleOrder,
        shuffleIndex,
      };
    }),
});
