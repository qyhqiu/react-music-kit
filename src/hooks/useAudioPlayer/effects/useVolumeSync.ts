import { useEffect, useRef } from 'react';
import { VOLUME_EPSILON } from '../constants';

type Deps = {
  storeVolume: number | undefined;
  volume: number;
  /** 底层 audio 音量设置（useAudio 的 setVolume） */
  setVolume: (v: number) => void;
  /**
   * 写回 player store 的音量（持久化的用户设置）。
   * 物理态拆分后，音量不再走物理 store 的 batchUpdate，
   * 而是通过 player store 的 setVolume action 触发持久化。
   */
  setStoreVolume: (v: number) => void;
};

/**
 * 双向同步：store <-> audio
 * - effect1：store 变化 → audio（仅当差值超阈值）
 * - effect2：audio 变化 → store（仅当差值超阈值）
 * 两个 effect 依赖各自方向的值，避免回环。
 */
export function useVolumeSync({
  storeVolume,
  volume,
  setVolume,
  setStoreVolume,
}: Deps) {
  // 标志位，用于区分本次音量变化是谁发起的
  const isSyncingFromStoreRef = useRef(false);
  // store → audio
  useEffect(() => {
    if (typeof storeVolume !== 'number') return;
    if (Math.abs(storeVolume - volume) > VOLUME_EPSILON) {
      isSyncingFromStoreRef.current = true; // 加锁
      setVolume(storeVolume);
      // 微任务解锁（确保当前事件循环内不会触发反向更新）
      setTimeout(() => {
        isSyncingFromStoreRef.current = false;
      }, 0);
    }
    // 仅依赖 storeVolume，避免 volume 触发回环
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeVolume]);

  // audio → store
  useEffect(() => {
    if (typeof storeVolume !== 'number') return;

    // ✅ 如果是因为 Store 驱动了 Audio，这里就不需要再写回 Store 了
    if (isSyncingFromStoreRef.current) return;

    if (Math.abs(storeVolume - volume) > VOLUME_EPSILON) {
      setStoreVolume(volume);
    }
  }, [setStoreVolume, storeVolume, volume]);
}
