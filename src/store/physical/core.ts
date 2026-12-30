import { createStore } from 'zustand/vanilla';

import { createPhysicalActions } from './actions';
import { initialPhysicalState } from './state';
import type { PlayerPhysicalStore } from './types';

/** 对外暴露的 Store 实例类型 */
export type PlayerPhysicalStoreApi = ReturnType<
  typeof createPlayerPhysicalStore
>;

export const DEFAULT_STORE_ID = '__default__';
const physicalStoreCache = new Map<string, PlayerPhysicalStoreApi>();

/**
 * 创建独立的物理态 Store 实例（内部专用）
 * 无持久化、纯内存状态：物理态随媒体事件高频变化，
 * 不放 persist store，避免每次 set 触发序列化落盘。
 */
export function createPlayerPhysicalStore() {
  return createStore<PlayerPhysicalStore>()((...args) => ({
    ...initialPhysicalState,
    ...createPhysicalActions(...args),
  }));
}

/** 获取或创建指定 ID 的物理态 Store 实例（内部/非 React 环境使用） */
export function getOrCreatePlayerPhysicalStore(
  storeId: string = DEFAULT_STORE_ID,
): PlayerPhysicalStoreApi {
  if (!physicalStoreCache.has(storeId)) {
    physicalStoreCache.set(storeId, createPlayerPhysicalStore());
  }
  return physicalStoreCache.get(storeId)!;
}

/** 清理指定实例的内存缓存（播放器彻底卸载 / 弹窗关闭时调用） */
export function removePlayerPhysicalStore(storeId: string = DEFAULT_STORE_ID) {
  physicalStoreCache.delete(storeId);
}

/** 引用计数（见 player core 的 acquirePlayerStore 说明） */
const physicalStoreRefCount = new Map<string, number>();

export function acquirePlayerPhysicalStore(
  storeId: string = DEFAULT_STORE_ID,
): PlayerPhysicalStoreApi {
  const count = physicalStoreRefCount.get(storeId) ?? 0;
  physicalStoreRefCount.set(storeId, count + 1);
  return getOrCreatePlayerPhysicalStore(storeId);
}

export function releasePlayerPhysicalStore(
  storeId: string = DEFAULT_STORE_ID,
): void {
  const count = (physicalStoreRefCount.get(storeId) ?? 1) - 1;
  if (count <= 0) {
    physicalStoreRefCount.delete(storeId);
    removePlayerPhysicalStore(storeId);
  } else {
    physicalStoreRefCount.set(storeId, count);
  }
}

/** 判断指定实例是否已创建 */
export function hasPlayerPhysicalStore(storeId: string = DEFAULT_STORE_ID) {
  return physicalStoreCache.has(storeId);
}
