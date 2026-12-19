import { useEffect } from 'react';

// 部分 TS 环境可能没有 WakeLock 类型，兼容处理
type WakeLockSentinelCompat = {
  release: () => Promise<void>;
};

export function useWakeLock(playing: boolean, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    // 防御性判断
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

    let sentinel: WakeLockSentinelCompat | null = null;
    let isMounted = true;

    const request = async () => {
      if (!playing || document.visibilityState !== 'visible') return;
      try {
        // 使用 any 破除某些未更新 TS 版本的报错
        const nav = navigator as any;
        const s = await nav.wakeLock.request('screen');

        if (!isMounted) {
          s.release().catch(() => {});
          return;
        }
        sentinel = s;
      } catch (err) {
        console.warn('[useAudioPlayer] 获取唤醒锁失败:', err);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && playing && isMounted) {
        request();
      }
    };

    if (playing) request();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) {
        sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
  }, [playing, enabled]);
}
