import { useStore } from 'zustand';
import type { PlaybackTimeState } from '../../../store/time/types';
import { usePlayerInstances } from '../instances';

/**
 * 订阅高精度时间（歌词、进度条等高频消费方）。
 *
 * 💡 支持获取的常用属性：
 * - currentTimeMs: 毫秒级时间
 * - currentTimeSeconds: 秒级
 * const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs);
 * const currentTimeSeconds = usePlaybackTimeStore(selectPlaybackTimeSeconds);
 * 全局调用某个实例的操作
 * const currentTime = usePlaybackTimeStore(selectPlaybackTimeMs,"sidebar-player");
 * @param selector 状态选择器
 * @param audioId 可选，指定播放器实例 ID。不传则自动从 Context 获取。
 */
export function usePlaybackTimeStore<T>(
  selector: (state: PlaybackTimeState) => T,
  audioId?: string,
): T {
  const { timeStore } = usePlayerInstances(audioId);
  return useStore(timeStore, selector);
}
