import { useStore } from 'zustand';
import type { PlayerState } from '../../../store/player/types';
import { usePlayerInstances } from '../instances';

/**
 * 订阅播放器状态
 *
 * 💡 支持获取的常用属性：
 * - 意图态: isPlaying, playMode, currentPlayingSongId, playList
 * - 音量: volume（持久化的用户设置）
 *
 * @param selector 状态选择器
 * @param audioId 可选，指定播放器实例 ID。不传则自动从 Context 获取。
 *
 * @example
 * // 1. 在 AudioPlayer 内部（自动获取）
 * const currentSong = usePlayerStore(selectCurrentSong);
 *
 * // 2. 在任意全局组件/弹窗中使用（指定实例）
 * const playList = usePlayerStore(selectPlayList, "sidebar-player");
 */
export function usePlayerStore<T>(
  selector: (state: PlayerState) => T,
  audioId?: string,
): T {
  const { store } = usePlayerInstances(audioId);
  return useStore(store, selector);
}
