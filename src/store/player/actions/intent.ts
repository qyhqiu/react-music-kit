import type { StateCreator } from 'zustand';
import { buildShuffleState, shuffleIds } from '../shuffle';
import type { IntentActions, PlayerStore } from '../types';

export const createIntentActions: StateCreator<
  PlayerStore,
  [],
  [],
  IntentActions
> = (set, get) => ({
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  setPlayMode: (playMode) =>
    set((state) => {
      if (playMode !== 'random') {
        return {
          playMode,
          shuffleOrder: [],
          shuffleIndex: -1,
        };
      }

      const { shuffleOrder, shuffleIndex } = buildShuffleState(
        state.playList,
        state.currentPlayingSongId,
      );

      return {
        playMode,
        shuffleOrder,
        shuffleIndex,
      };
    }),

  setCurrentPlayingSongId: (currentPlayingSongId) =>
    set({ currentPlayingSongId }),

  regenerateShuffleOrder: (currentSongId) =>
    set((state) => {
      const targetId = currentSongId ?? state.currentPlayingSongId;
      const { shuffleOrder, shuffleIndex } = buildShuffleState(
        state.playList,
        targetId,
      );
      return { shuffleOrder, shuffleIndex };
    }),

  nextShuffleSongId: (offset) => {
    const state = get();
    const list = state.playList;
    if (!list.length) return null;
    if (list.length === 1) return list[0].id;

    const validIds = new Set(list.map((s) => s.id));
    let order = state.shuffleOrder.filter((id) => validIds.has(id));

    // 防御性补齐（正常 playlist action 已同步）
    for (const s of list) {
      if (!order.includes(s.id)) order.push(s.id);
    }

    let index = state.shuffleIndex;
    const currentId = state.currentPlayingSongId;

    if (currentId != null) {
      const curPos = order.indexOf(currentId);
      if (curPos >= 0) index = curPos;
    }

    if (index < 0 || index >= order.length) {
      const built = buildShuffleState(list, currentId);
      order = built.shuffleOrder;
      index = built.shuffleIndex;
    }

    let nextIndex = index + offset;

    if (offset > 0 && nextIndex >= order.length) {
      // 新一轮洗牌：把当前曲放到队尾，避免下一轮过快重复
      const newOrder = shuffleIds(list.map((s) => s.id));
      if (currentId != null) {
        const curPos = newOrder.indexOf(currentId);
        if (curPos >= 0 && curPos !== newOrder.length - 1) {
          [newOrder[curPos], newOrder[newOrder.length - 1]] = [
            newOrder[newOrder.length - 1],
            newOrder[curPos],
          ];
        }
      }
      const nextId = newOrder[0];
      set({ shuffleOrder: newOrder, shuffleIndex: 0 });
      return nextId ?? null;
    }

    if (offset < 0 && nextIndex < 0) {
      nextIndex = order.length - 1;
    } else if (nextIndex < 0 || nextIndex >= order.length) {
      nextIndex = ((nextIndex % order.length) + order.length) % order.length;
    }

    const nextId = order[nextIndex];
    if (nextId == null) return null;

    set({ shuffleOrder: order, shuffleIndex: nextIndex });
    return nextId;
  },
  // 音量：持久化的用户设置（非意图态，但同属业务可写层）。
  // 由 useAudioPlayer 的 useVolumeSync 在 audio → store 方向调用，触发持久化。
  setVolume: (volume) => set({ volume }),
});
