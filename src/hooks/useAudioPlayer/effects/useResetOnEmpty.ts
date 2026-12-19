import { useEffect } from 'react';

type Deps = {
  playListLength: number;
  setPlaybackRate: (rate: number) => void;
};

/**
 * 边界处理：当播放列表被清空时，重置底层物理态倍速为 1。
 * 防止用户空列表选倍速，或清空列表后，新添加的歌曲以异常倍速播放。
 */
export function useResetOnEmpty({ playListLength, setPlaybackRate }: Deps) {
  useEffect(() => {
    if (playListLength === 0) {
      setPlaybackRate(1);
    }
  }, [playListLength, setPlaybackRate]);
}
