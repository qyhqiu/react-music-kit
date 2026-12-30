import { useEffect, useMemo, useRef } from 'react';
import { useStore } from 'zustand';

import type { HistoryStoreApi } from '../../store/history/core';
import { attachHistoryPersistence } from '../../store/history/persist';
import { selectRecentPlays } from '../../store/history/selectors';
import type { HistoryConfig } from '../../store/history/types';

import { bindHistoryActions } from './actions';
import { emptyStore, resolveEntry } from './instances';
import type { UseHistoryOptions, UseHistoryReturn } from './types';

/**
 * 播放历史 Hook（唯一对外 API，不暴露 store 实例）。
 *
 * @example
 * const webStorage: HistoryStorage = {
 *   getItem: (k) => localStorage.getItem(k),
 *   setItem: (k, v) => localStorage.setItem(k, v),
 *   removeItem: (k) => localStorage.removeItem(k),
 * };
 *
 * const history = useHistory({
 *   namespace: userId,                       // 登出传 null
 *   storage: webStorage,
 *   storageKey: `app:history:${userId}`,     // 账号隔离由业务拼 key
 * });
 *
 * // 接播放器 'played' 事件
 * useAudioPlayer({
 *   onEvent: (e) => {
 *     if (e.type === 'played') history.addRecord({ song: e.song, playedMs: e.playedMs });
 *   },
 * });
 */
export function useHistory(options: UseHistoryOptions): UseHistoryReturn {
  const {
    namespace,
    storage,
    storageKey,
    debounceMs = 500,
    recentLimit = 100,
    maxRecords,
    dedupeWindowMs,
  } = options;

  // 实例标识 = namespace + storageKey：同一账号不同 storageKey 相互隔离，
  // 同一标识的多个组件共享同一实例
  const resolvedStorageKey =
    storageKey ?? `music-kit:play-history:${namespace}`;
  const instanceKey = namespace ? `${namespace}::${resolvedStorageKey}` : null;

  // 实例配置仅在创建时生效；读最新值，避免成为 useMemo 依赖
  const configRef = useRef<HistoryConfig>({ maxRecords, dedupeWindowMs });
  configRef.current = { maxRecords, dedupeWindowMs };

  // 渲染期幂等解析实例：instanceKey 切换的同一帧即拿到新实例，不串账号
  const store = useMemo<HistoryStoreApi | null>(
    () =>
      instanceKey ? resolveEntry(instanceKey, configRef.current).store : null,
    [instanceKey],
  );

  // 持久化参数只在挂载/卸载时读取，避免业务侧对象字面量导致反复挂载
  const persistRef = useRef({
    storage,
    storageKey: resolvedStorageKey,
    debounceMs,
  });
  persistRef.current = {
    storage,
    storageKey: resolvedStorageKey,
    debounceMs,
  };

  useEffect(() => {
    if (!instanceKey || !store) return;

    const entry = resolveEntry(instanceKey, configRef.current);
    entry.refCount += 1;
    // 同一实例只挂一份持久化（首个挂载者的 storage 生效）
    if (!entry.detachPersist && persistRef.current.storage) {
      const {
        storage: st,
        storageKey: key,
        debounceMs: wait,
      } = persistRef.current;
      entry.detachPersist = attachHistoryPersistence(entry.store, {
        storageKey: key,
        storage: st,
        debounceMs: wait,
      });
      entry.storage = st;
    } else if (
      process.env.NODE_ENV !== 'production' &&
      entry.storage &&
      persistRef.current.storage &&
      entry.storage !== persistRef.current.storage
    ) {
      // dev 告警：同一实例（namespace + storageKey）挂载了不同的存储适配器，
      // 数据以首个挂载者的 storage 为准，后挂载者的介质收不到写入。
      console.warn(
        `[useHistory] 实例 "${instanceKey}" 已被其他组件以不同的 storage 适配器挂载，` +
          '持久化以首个挂载者的 storage 为准。请确保同一 namespace + storageKey 使用同一存储适配器。',
      );
    }

    return () => {
      entry.refCount -= 1;
      if (entry.refCount <= 0) {
        // 卸载 / 登出 / 切实例：取消订阅 + flush 未落盘变更；
        // 下次进入同一实例标识时重新 hydrate，保证与 storage 一致
        entry.detachPersist?.();
        entry.detachPersist = undefined;
        entry.storage = undefined;
      }
    };
  }, [instanceKey, store]);

  const records = useStore(store ?? emptyStore, (s) => s.records);

  const recentList = useMemo(
    () => selectRecentPlays({ records }, recentLimit),
    [records, recentLimit],
  );

  const actions = useMemo(() => bindHistoryActions(store), [store]);

  return { records, recentList, ...actions };
}

export * from './types';
