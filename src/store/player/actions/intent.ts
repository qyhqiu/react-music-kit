import type { StateCreator } from 'zustand';
import type { SongItem } from '../../../types';
import { buildShuffleState, shuffleIds } from '../shuffle';
import type { IntentActions, PlayerStore } from '../types';

/** 校验预生成的下一轮顺序是否仍适用于当前列表 */
function isValidPendingOrder(
  order: number[] | null,
  list: SongItem[],
  currentId: number | null,
): order is number[] {
  if (!order) return false;
  if (order.length !== list.length) return false;
  if (currentId !== null && order[order.length - 1] !== currentId) {
    return false;
  }
  const ids = new Set(list.map((s) => s.id));
  return order.every((id) => ids.has(id));
}
/** 生成下一轮洗牌顺序：把当前曲放到队尾，避免下一轮第一首立即重复当前曲 */
function buildNextRoundOrder(list: SongItem[], currentId: number | null) {
  const newOrder = shuffleIds(list.map((s) => s.id));
  if (currentId !== null) {
    const curPos = newOrder.indexOf(currentId);
    if (curPos >= 0 && curPos !== newOrder.length - 1) {
      [newOrder[curPos], newOrder[newOrder.length - 1]] = [
        newOrder[newOrder.length - 1],
        newOrder[curPos],
      ];
    }
  }
  return newOrder;
}

/** 判断 shuffleOrder 是否完整覆盖当前列表 */
function isValidShuffleOrder(order: number[], list: SongItem[]): boolean {
  if (order.length !== list.length) return false;
  const ids = new Set(list.map((s) => s.id));
  return order.every((id) => ids.has(id));
}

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
          pendingNextShuffleOrder: null,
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
        pendingNextShuffleOrder: null,
      };
    }),

  setCurrentPlayingSongId: (currentPlayingSongId) =>
    set({ currentPlayingSongId }),

  /**
   * 恢复洗牌队列（快照恢复用）：order 需完整覆盖当前列表，否则忽略
   * （此时 setPlayMode 已生成合法队列）。
   */
  restoreShuffle: (order, index) =>
    set((state) => {
      if (!isValidShuffleOrder(order, state.playList)) return state;
      return {
        shuffleOrder: [...order],
        shuffleIndex: Math.min(Math.max(index, -1), order.length - 1),
        pendingNextShuffleOrder: null,
      };
    }),

  regenerateShuffleOrder: (currentSongId) =>
    set((state) => {
      const targetId = currentSongId ?? state.currentPlayingSongId;
      const { shuffleOrder, shuffleIndex } = buildShuffleState(
        state.playList,
        targetId,
      );
      return {
        shuffleOrder,
        shuffleIndex,
        pendingNextShuffleOrder: null,
      };
    }),

  nextShuffleSongId: (offset) => {
    const state = get();
    const list = state.playList;
    if (!list.length) return null;
    if (list.length === 1) return list[0].id;

    const currentId = state.currentPlayingSongId;

    let order: number[];
    let index: number;

    if (!isValidShuffleOrder(state.shuffleOrder, list)) {
      // 无效队列（初始 random / 持久化恢复 / 异常状态）：
      // 真正洗牌，不再按列表顺序补齐
      const built = buildShuffleState(list, currentId);
      order = built.shuffleOrder;
      index = built.shuffleIndex;
    } else {
      order = state.shuffleOrder;
      index = state.shuffleIndex;
      if (currentId !== null) {
        const curPos = order.indexOf(currentId);
        if (curPos >= 0) index = curPos;
      }
    }

    let nextIndex = index + offset;

    if (offset > 0 && nextIndex >= order.length) {
      // 到队尾：优先复用 peek 预生成的下一轮顺序，避免两次随机不一致
      const newOrder = isValidPendingOrder(
        state.pendingNextShuffleOrder,
        list,
        currentId,
      )
        ? state.pendingNextShuffleOrder
        : buildNextRoundOrder(list, currentId);

      const nextId = newOrder[0];
      set({
        shuffleOrder: newOrder,
        shuffleIndex: 0,
        pendingNextShuffleOrder: null,
      });
      return nextId ?? null;
    }

    if (offset < 0 && nextIndex < 0) {
      nextIndex = order.length - 1;
    } else if (nextIndex < 0 || nextIndex >= order.length) {
      nextIndex = ((nextIndex % order.length) + order.length) % order.length;
    }

    const nextId = order[nextIndex];
    if (nextId === undefined) return null;

    // 正常推进：清掉可能残留的队尾预测，避免跨状态复用
    set({
      shuffleOrder: order,
      shuffleIndex: nextIndex,
      pendingNextShuffleOrder: null,
    });
    return nextId;
  },

  peekShuffleSongId: (offset) => {
    const state = get();
    const list = state.playList;
    if (!list.length) return null;
    if (list.length === 1) return list[0].id;

    const currentId = state.currentPlayingSongId;

    let order: number[];
    let index: number;

    if (!isValidShuffleOrder(state.shuffleOrder, list)) {
      // 无效队列：先初始化洗牌并写回（不推进），保证后续 next 与预加载看到同一份队列
      const built = buildShuffleState(list, currentId);
      order = built.shuffleOrder;
      index = built.shuffleIndex;
      set({
        shuffleOrder: order,
        shuffleIndex: index,
        pendingNextShuffleOrder: null,
      });
    } else {
      order = state.shuffleOrder;
      index = state.shuffleIndex;
      if (currentId !== null) {
        const curPos = order.indexOf(currentId);
        if (curPos >= 0) index = curPos;
      }
    }

    let nextIndex = index + offset;

    if (offset > 0 && nextIndex >= order.length) {
      // 到队尾：生成并暂存下一轮顺序，next 到队尾时复用同一份
      let pending = state.pendingNextShuffleOrder;
      if (!isValidPendingOrder(pending, list, currentId)) {
        pending = buildNextRoundOrder(list, currentId);
        set({ pendingNextShuffleOrder: pending });
      }
      return pending[0] ?? null;
    }

    if (offset < 0 && nextIndex < 0) {
      nextIndex = order.length - 1;
    } else if (nextIndex < 0 || nextIndex >= order.length) {
      nextIndex = ((nextIndex % order.length) + order.length) % order.length;
    }

    return order[nextIndex] ?? null;
  },

  setVolume: (volume) => set({ volume }),
});
