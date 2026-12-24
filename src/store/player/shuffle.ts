import type { SongItem } from '../../types';

/** Fisher-Yates 洗牌 */
export function shuffleIds(ids: number[]): number[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 基于播放列表生成洗牌状态。
 * 若当前歌曲在列表中，将其放到队列开头：
 * - 下一首（+1）从其他歌开始
 * - 上一首（-1）回绕到末尾
 */
export function buildShuffleState(
  list: SongItem[],
  currentId?: number | null,
): { shuffleOrder: number[]; shuffleIndex: number } {
  const ids = list.map((s) => s.id);
  if (!ids.length) {
    return { shuffleOrder: [], shuffleIndex: -1 };
  }

  const order = shuffleIds(ids);

  if (currentId != null) {
    const curIdx = order.indexOf(currentId);
    if (curIdx > 0) {
      [order[0], order[curIdx]] = [order[curIdx], order[0]];
    }
    return { shuffleOrder: order, shuffleIndex: 0 };
  }

  return { shuffleOrder: order, shuffleIndex: 0 };
}

/**
 * 列表增删后同步洗牌队列：
 * - 移除已不在列表中的 id
 * - 新增 id 洗牌后追加到队列尾部
 * - 尽量让 shuffleIndex 指向当前播放歌曲
 */
export function syncShuffleAfterListChange(
  prevOrder: number[],
  prevIndex: number,
  list: SongItem[],
  currentId?: number | null,
): { shuffleOrder: number[]; shuffleIndex: number } {
  if (!list.length) {
    return { shuffleOrder: [], shuffleIndex: -1 };
  }

  const validIds = new Set(list.map((s) => s.id));
  const order = prevOrder.filter((id) => validIds.has(id));
  const existing = new Set(order);

  const newIds = list.filter((s) => !existing.has(s.id)).map((s) => s.id);

  if (newIds.length) {
    order.push(...shuffleIds(newIds));
  }

  let index: number;

  if (currentId != null) {
    const curPos = order.indexOf(currentId);
    if (curPos >= 0) {
      index = curPos;
    } else {
      order.push(currentId);
      index = order.length - 1;
    }
  } else {
    index = prevIndex >= 0 ? Math.min(prevIndex, order.length - 1) : 0;
  }

  return {
    shuffleOrder: order,
    shuffleIndex: Math.max(0, index),
  };
}
