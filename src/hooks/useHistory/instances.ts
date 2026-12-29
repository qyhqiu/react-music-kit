import type { HistoryStoreApi } from '../../store/history/core';
import { createHistoryStore } from '../../store/history/core';
import type { HistoryConfig, HistoryStorage } from '../../store/history/types';

/**
 * ⚠️ 内部模块：仅供 ./index 使用，不对外导出。
 * 实例表生命周期管理。
 * 实例标识 = `${namespace}::${storageKey}`：
 * - 同一账号（namespace）下不同 storageKey（不同数据源）**相互隔离**；
 * - 同一标识的多个组件**共享同一实例**（数据互通，持久化只挂一份）。
 */

export interface HistoryInstanceEntry {
  store: HistoryStoreApi;
  /** 当前订阅中的组件数（0 即无组件在用） */
  refCount: number;
  /** 已挂载的持久化 cleanup；同一实例最多一份 */
  detachPersist?: () => void;
  /** 当前持久化生效的存储适配器（与 detachPersist 同生命周期，用于 dev 告警） */
  storage?: HistoryStorage;
}

/**
 * 实例标识 → 实例表。
 * 为什么 refCount 归零只 detach、不 delete：store 在渲染期按标识解析，
 * 若归零即删除，StrictMode 重挂载 / 多组件先后挂载时会出现
 * “已挂载组件仍持旧实例、新渲染拿到新实例”的数据分裂。
 * 条目数 = 会话内出现过的实例标识数，可忽略；HMR / SSR 模块重载时自然重置，
 * 数据经 storage 重新 hydrate 恢复，不串数据（key 由实例标识派生）。
 */
const instanceMap = new Map<string, HistoryInstanceEntry>();

/** 未登录（namespace 为 null）时订阅的空 store，保证 hooks 调用顺序稳定 */
export const emptyStore = createHistoryStore();

/** 渲染期幂等解析实例：instanceKey 切换的同一帧即拿到新实例，不串账号 */
export function resolveEntry(
  instanceKey: string,
  config: HistoryConfig,
): HistoryInstanceEntry {
  let entry = instanceMap.get(instanceKey);
  if (!entry) {
    entry = { store: createHistoryStore(config), refCount: 0 };
    instanceMap.set(instanceKey, entry);
  }
  return entry;
}
