import { useEffect } from 'react';

type Deps = {
  audioEl: HTMLAudioElement | null;
  playing: boolean;
  setCurrentTimeBySeconds: (t: number) => void;
};

/** rAF 循环把 audio.currentTime 高精度写入 time store（供歌词消费） */
export function useRafTimeSync({
  audioEl,
  playing,
  setCurrentTimeBySeconds,
}: Deps) {
  useEffect(() => {
    if (!audioEl || !playing) return;
    let rafId = 0;
    const loop = () => {
      setCurrentTimeBySeconds(audioEl.currentTime);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [audioEl, playing, setCurrentTimeBySeconds]);

  // 暂停时强制同步一次最终位置
  useEffect(() => {
    if (audioEl && !playing) {
      setCurrentTimeBySeconds(audioEl.currentTime);
    }
  }, [audioEl, playing, setCurrentTimeBySeconds]);
}
