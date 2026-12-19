import type { StateCreator } from 'zustand';
import type { PlayerControllerActions, PlayerControllerStore } from './types';

export const createControllerActions: StateCreator<
  PlayerControllerStore,
  [],
  [],
  PlayerControllerActions
> = (set) => ({
  register: (id, controller) =>
    set((state) => ({
      controllers: { ...state.controllers, [id]: controller },
    })),
  unregister: (id, controller) =>
    set((state) => {
      if (!(id in state.controllers)) return state;

      const current = state.controllers[id];
      // 传了 controller 且不是同一个 proxy，说明已被新实例覆盖，不能误删
      if (controller && current !== controller) return state;

      const next = { ...state.controllers };
      delete next[id];
      return { controllers: next };
    }),
});
