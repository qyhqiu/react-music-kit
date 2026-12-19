import type { PlayerControllerState } from './types';

/** 获取指定 id 的控制器（返回函数以支持在组件内使用） */
export const selectController =
  (id: string) => (state: PlayerControllerState) =>
    state.controllers[id] ?? null;
