import type { HistoryState, HistoryStoreApi } from '../../store/history/core';

import type { UseHistoryReturn } from './types';

/**
 * ⚠️ 内部模块：仅供 ./index 使用，不对外导出。
 * 把 store 实例的 actions 绑定为业务 API；store 为 null（未登录）时返回 noop，
 * 保持 API 形状稳定。
 */

export type HistoryActions = Pick<
  UseHistoryReturn,
  'addRecord' | 'removeRecord' | 'removeSong' | 'clear'
>;

const noopActions: Pick<
  HistoryState,
  'addRecord' | 'removeRecord' | 'removeSong' | 'clear'
> = {
  addRecord: () => undefined,
  removeRecord: () => undefined,
  removeSong: () => undefined,
  clear: () => undefined,
};

export function bindHistoryActions(
  store: HistoryStoreApi | null,
): HistoryActions {
  if (!store) return noopActions;

  return {
    addRecord: store.getState().addRecord,
    removeRecord: store.getState().removeRecord,
    removeSong: store.getState().removeSong,
    clear: store.getState().clear,
  };
}
