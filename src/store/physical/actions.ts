import type { StateCreator } from 'zustand';
import { initialPhysicalState } from './state';
import type {
  PhysicalActions,
  PhysicalState,
  PlayerPhysicalStore,
} from './types';

/**
 * 物理态同步通道：由 useAudioPlayer 内部调用，把 Audio 元素的真实状态写回 Store。
 * 业务层不应直接调用（意图态请用 player store 的 IntentActions）。
 *
 * batchUpdate 只写入真正变化的字段：
 * - 全部字段与当前值相等时返回原 state（zustand 跳过通知，订阅者不重渲染）；
 * - 避免音量双向同步等场景的同值回写触发一轮无谓的订阅通知。
 */
export const createPhysicalActions: StateCreator<
  PlayerPhysicalStore,
  [],
  [],
  PhysicalActions
> = (set) => ({
  batchUpdate: (payload) =>
    set((state) => {
      const changedKeys = (
        Object.keys(payload) as (keyof PhysicalState)[]
      ).filter((key) => !Object.is(state[key], payload[key]));
      if (!changedKeys.length) return state;
      const patch = Object.fromEntries(
        changedKeys.map((key) => [key, payload[key]]),
      ) as Partial<PhysicalState>;
      return Object.assign({}, state, patch);
    }),

  /** 卸载清理：复位全部物理态，供 useAudioPlayer 卸载时调用 */
  reset: () => set(initialPhysicalState),
});
