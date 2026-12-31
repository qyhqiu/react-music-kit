import { useMemo } from 'react';
import { useStore } from 'zustand';

import { playerControllerStore } from '../../../store/controller/core';
import { selectController } from '../../../store/controller/selectors';
import type { IPlayerActions } from '../../../types';
import { usePlayerInstances } from '../instances';

const warnIgnored = (action: string) => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[usePlayerActions] 控制器未注册（${action}），本次调用被忽略——` +
        '请确认 useAudioPlayer / AudioPlayer 已挂载且 audioId 一致。',
    );
  }
};

const createFallbackActions = (audioId: string): IPlayerActions =>
  new Proxy({} as IPlayerActions, {
    get: (_, prop) => {
      if (typeof prop === 'symbol' || prop === 'then' || prop === 'toJSON') {
        return undefined;
      }

      return (...args: unknown[]) => {
        const current = playerControllerStore.getState().controllers[audioId];
        if (current) {
          const fn = Reflect.get(current, prop);
          if (typeof fn === 'function') {
            return Reflect.apply(fn, current, args);
          }
        }
        warnIgnored(String(prop));
        return Promise.resolve();
      };
    },
  });

/**
 * 一次性获取 useAudioPlayer 封装的操作方法（命令控制面，不含快照）。
 *
 * 💡 包含：
 * - 播放控制: onTogglePlay, playNext, playPrev, onSeek, onSeekForward, onSeekBackward, onSwitchPlayMode
 * - 音量/倍速: onVolumeChange, onRateChange, onToggleMute
 * - 底层方法: mute, unmute
 * - 列表操作: switchToPlaylistSong, removeFromPlaylist, clearPlaylist, addToPlaylist, addSongsAndPlay,
 *   insertToPlaylist, movePlaylistSong, replacePlaylist
 *
 * ⚠️ 快照读写（getSnapshot / restoreSnapshot）不在此处：
 * - 使用 `<AudioPlayer onReady>` 获取（与挂载生命周期对齐，推荐）
 * - 或使用 `useAudioPlayer` 返回值（自定义播放器场景）
 * 避免未注册时调用静默丢失。
 */
export function usePlayerActions(audioId?: string): IPlayerActions {
  const { audioId: finalId } = usePlayerInstances(audioId);

  const controller = useStore(playerControllerStore, selectController(finalId));

  const fallback = useMemo(() => createFallbackActions(finalId), [finalId]);

  return controller || fallback;
}
