import { useEffect, type RefObject } from 'react';

import type { SongItem } from '../../../types';

type Deps = {
  audioEl: HTMLAudioElement | null;
  isReady: boolean;
  currentSong: SongItem | null;
  isPlayingIntent: boolean;
  play: () => void;
  pause: () => void;
  loadedSongIdRef: RefObject<number | null>;
  loadingSongIdRef: RefObject<number | null>;
  isSwitchingSrcRef: RefObject<boolean>;
  /** 系统音频打断期间不自动对齐播放 */
  isInterruptedRef?: RefObject<boolean>;

  isRecoveringRef?: RefObject<boolean>;
};

export function useIntentAlign(deps: Deps) {
  const {
    audioEl,
    isReady,
    currentSong,
    isPlayingIntent,
    play,
    pause,
    loadedSongIdRef,
    loadingSongIdRef,
    isSwitchingSrcRef,
    isInterruptedRef,
    isRecoveringRef,
  } = deps;

  useEffect(() => {
    if (!audioEl || !isReady) return;
    // 核心拦截：如果底层正在执行切源并等待自动播放，外部绝对不要干预！
    // 此时 isSwitchingSrcRef.current 是 true，直到 el.play() 执行完毕才会变 false。
    if (isSwitchingSrcRef.current) return;
    if (isInterruptedRef?.current) return;
    if (isRecoveringRef?.current) return;
    // 只有当前歌曲确实加载完毕，且无新请求在途时才干预
    if (currentSong?.id !== loadedSongIdRef.current) return;
    if (loadingSongIdRef.current !== null) return;

    // 意图播放但物理暂停，触发播放
    if (isPlayingIntent && audioEl.paused) {
      play();
    }
    // 意图暂停但物理正在播放，触发暂停
    else if (!isPlayingIntent && !audioEl.paused) {
      pause();
    }
  }, [
    audioEl,
    isReady,
    currentSong,
    play,
    pause,
    isPlayingIntent,
    loadedSongIdRef,
    loadingSongIdRef,
    isSwitchingSrcRef,
    isInterruptedRef,
    isRecoveringRef,
  ]);
}
