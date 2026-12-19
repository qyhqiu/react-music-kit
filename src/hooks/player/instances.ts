import { useContext } from 'react';

import { getController } from '../../store/controller/core';
import { getOrCreatePlayerPhysicalStore } from '../../store/physical/core';
import {
  getOrCreatePlayerStore,
  hasPlayerStore,
} from '../../store/player/core';
import { getOrCreatePlaybackTimeStore } from '../../store/time/core';
import { AudioPlayerContext } from './context';

/**
 * 内部辅助 Hook：智能获取 Store 实例。
 * 1. 优先显式 audioId
 * 2. 其次 AudioPlayerContext.audioId
 * 3. 兜底 "__default__"
 *
 * ⚠️ 仅 store/hooks.ts 内部使用，不从公共入口导出。
 */
export function usePlayerInstances(audioId?: string) {
  const ctx = useContext(AudioPlayerContext);
  const finalId = audioId || ctx?.audioId || '__default__';

  if (process.env.NODE_ENV !== 'production' && !hasPlayerStore(finalId)) {
    const registered = getController(finalId);
    if (!registered) {
      console.warn(
        `[AudioPlayer] 正在为尚未挂载播放器的实例 "${finalId}" 创建 store。` +
          '请确认 audioId 与 <AudioPlayer audioId="..."> 保持一致（拼写错误会导致读到空状态）。',
      );
    }
  }

  return {
    audioId: finalId,
    store: getOrCreatePlayerStore(finalId),
    physicalStore: getOrCreatePlayerPhysicalStore(finalId),
    timeStore: getOrCreatePlaybackTimeStore(finalId),
  };
}
