import { createStore } from 'zustand/vanilla';

import type { IPlayerActions } from '../../types';
import { createControllerActions } from './actions';
import { initialControllerState } from './state';
import type { PlayerControllerStore } from './types';

/** Vanilla store 实例类型 */
export type PlayerControllerStoreApi = ReturnType<
  typeof createPlayerControllerStore
>;

/** 创建独立的控制器注册中心（纯 vanilla，不依赖 React） */
export function createPlayerControllerStore() {
  return createStore<PlayerControllerStore>()((...args) => ({
    ...initialControllerState,
    ...createControllerActions(...args),
  }));
}

/** 全局单例注册中心 */
export const playerControllerStore = createPlayerControllerStore();

/** 注册控制器（供 useAudioPlayer 挂载时调用） */
export function registerController(id: string, controller: IPlayerActions) {
  playerControllerStore.getState().register(id, controller);
}

/** 注销控制器（供 useAudioPlayer 卸载时调用） */
export function unregisterController(id: string, controller?: IPlayerActions) {
  playerControllerStore.getState().unregister(id, controller);
}

/** 获取指定实例的控制器（开发校验用） */
export function getController(id: string): IPlayerActions | null {
  return playerControllerStore.getState().controllers[id] ?? null;
}
