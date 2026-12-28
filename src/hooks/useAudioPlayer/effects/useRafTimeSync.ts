import { useEffect } from 'react';

type Deps = {
  audioEl: HTMLAudioElement | null;
  playing: boolean;
  setCurrentTimeBySeconds: (t: number) => void;
};

/**
 * rAF 循环把 audio.currentTime 高精度写入 time store（供歌词/高精度进度条消费）。
 *
 * 后台耗电优化：
 * - 页面隐藏（visibilityState === 'hidden'）时停止 rAF，并同步一次最终位置；
 * - 页面重新可见且仍在播放时，立即同步并恢复 rAF；
 * - 暂停时同步一次最终位置（原有行为）。
 */
export function useRafTimeSync({
  audioEl,
  playing,
  setCurrentTimeBySeconds,
}: Deps) {
  useEffect(() => {
    if (!audioEl || !playing) return;
    if (typeof document === 'undefined') return;

    let rafId = 0;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      if (document.visibilityState === 'visible') {
        setCurrentTimeBySeconds(audioEl.currentTime);
      }
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (stopped || rafId) return;
      rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      // 隐藏/暂停前同步一次最终位置
      setCurrentTimeBySeconds(audioEl.currentTime);
    };

    if (document.visibilityState === 'hidden') {
      // 隐藏状态：不启动 rAF，仅同步一次
      setCurrentTimeBySeconds(audioEl.currentTime);
    } else {
      start();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // 恢复可见：同步一次当前时间并重启 rAF
        setCurrentTimeBySeconds(audioEl.currentTime);
        start();
      } else {
        stop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
  }, [audioEl, playing, setCurrentTimeBySeconds]);

  // 暂停时强制同步一次最终位置
  useEffect(() => {
    if (audioEl && !playing) {
      setCurrentTimeBySeconds(audioEl.currentTime);
    }
  }, [audioEl, playing, setCurrentTimeBySeconds]);
}
