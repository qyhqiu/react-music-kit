import { useStore } from 'zustand';
import type { PhysicalState } from '../../../store/physical';
import { usePlayerInstances } from '../instances';

/**
 * 订阅物理态状态（真实在播 / 时长 / 缓冲 / 直播…）。
 *
 * 物理态随媒体事件高频变化且不持久化，因此与 player store 分离、
 * 走独立的非持久化 store（与时间 store 同构），高频更新不触发任何落盘。
 *
 * 💡 支持获取的常用属性：
 * - playing, isReady, duration, playbackRate, audioEl
 * - buffering, buffered, ended, isLive, seeking, muted, preservesPitch
 *
 * @example
 * const playing = usePlayerPhysicalStore(selectPlaying);
 * const duration = usePlayerPhysicalStore(selectDuration);
 *
 * @param selector 状态选择器
 * @param audioId 可选，指定播放器实例 ID。不传则自动从 Context 获取。
 */
export function usePlayerPhysicalStore<T>(
  selector: (state: PhysicalState) => T,
  audioId?: string,
): T {
  const { physicalStore } = usePlayerInstances(audioId);
  return useStore(physicalStore, selector);
}
