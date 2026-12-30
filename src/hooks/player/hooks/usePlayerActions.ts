import { useStore } from 'zustand';

import type { IPlayerActions } from '../../../types';

import { playerControllerStore } from '../../../store/controller/core';
import { selectController } from '../../../store/controller/selectors';
import { usePlayerInstances } from '../instances';

const warnIgnored = (action: string) => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[usePlayerActions] 控制器未注册（${action}），本次调用被忽略——` +
        '请确认 useAudioPlayer / AudioPlayer 已挂载且 audioId 一致。',
    );
  }
};

const fallbackActions = new Proxy({} as IPlayerActions, {
  get: (_, prop) => {
    if (typeof prop === 'symbol' || prop === 'then' || prop === 'toJSON') {
      return undefined;
    }

    return (...args: unknown[]) => {
      void args;
      warnIgnored(String(prop));
      return Promise.resolve();
    };
  },
});

/**
 * 一次性获取 useAudioPlayer 内部封装的操作方法。
 *
 * 💡 包含：
 * - 播放控制: onTogglePlay, playNext, playPrev, onSeek, onSeekForward, onSeekBackward, onSwitchPlayMode
 * - 音量/倍速: onVolumeChange, onRateChange, onToggleMute
 * - 底层方法: mute, unmute
 * - 列表操作: switchToPlaylistSong, removeFromPlaylist, clearPlaylist, addToPlaylist, addSongsAndPlay,
  insertToPlaylist, movePlaylistSong, replacePlaylist
 *
 * @param audioId 可选，指定播放器实例 ID。不传则自动从 Context 获取。
 *
 * @example
 * // 1. 在 AudioPlayer 内部（自动获取）
 * const { onTogglePlay } = usePlayerActions();
 *
 * // 2. 全局调用某个实例的操作
 * const { onTogglePlay } = usePlayerActions("sidebar-player");
 */
export function usePlayerActions(audioId?: string): IPlayerActions {
  const { audioId: finalId } = usePlayerInstances(audioId);

  const controller = useStore(playerControllerStore, selectController(finalId));

  return controller || fallbackActions;
}
