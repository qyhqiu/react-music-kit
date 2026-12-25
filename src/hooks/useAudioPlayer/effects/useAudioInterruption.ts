import { useEffect, useRef, type RefObject } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';

export interface UseAudioInterruptionDeps {
  enabled?: boolean;
  audioEl: HTMLAudioElement | null;
  store: PlayerStoreApi;

  /** 系统打断时立即暂停（不淡出） */
  pause: () => void;
  play: () => Promise<void> | void;
  setIsPlaying: (v: boolean) => void;

  isSwitchingSrcRef?: RefObject<boolean>;
  loadingSongIdRef?: RefObject<number | null>;
  /** 重载 / 恢复进行中（如网络恢复）期间的 pause 不算系统打断 */
  ignorePauseRef?: RefObject<{ songId: number; time: number } | null>;

  resumeOnInterruptionEnd?: boolean;

  onInterruptionStart?: () => void;
  onInterruptionEnd?: (resumed: boolean) => void;
}

export function useAudioInterruption(deps: UseAudioInterruptionDeps) {
  const {
    enabled = true,
    audioEl,
    store,
    pause,
    play,
    setIsPlaying,
    isSwitchingSrcRef,
    loadingSongIdRef,
    ignorePauseRef,
    resumeOnInterruptionEnd = false,
    onInterruptionStart,
    onInterruptionEnd,
  } = deps;

  const interruptedRef = useRef(false);
  const wasPlayingBeforeRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  useEffect(() => {
    if (!enabled) return;

    const clearResumeTimer = () => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };

    const markInterrupted = () => {
      if (interruptedRef.current) return;
      interruptedRef.current = true;
      wasPlayingBeforeRef.current = true;
      depsRef.current.setIsPlaying(false);
      depsRef.current.pause(); // 立即暂停，避免系统打断后继续出声
      depsRef.current.onInterruptionStart?.();
    };

    const tryResume = () => {
      if (!interruptedRef.current) return;

      const shouldResume =
        depsRef.current.resumeOnInterruptionEnd &&
        wasPlayingBeforeRef.current &&
        store.getState().playList.length > 0;

      interruptedRef.current = false;
      wasPlayingBeforeRef.current = false;
      clearResumeTimer();

      if (!shouldResume) {
        depsRef.current.onInterruptionEnd?.(false);
        return;
      }

      depsRef.current.setIsPlaying(true);
      try {
        const p = depsRef.current.play();
        if (p && typeof (p as Promise<void>).then === 'function') {
          (p as Promise<void>).catch(() => {
            depsRef.current.setIsPlaying(false);
          });
        }
      } catch {
        depsRef.current.setIsPlaying(false);
      }

      resumeTimerRef.current = setTimeout(() => {
        resumeTimerRef.current = null;
        const el = depsRef.current.audioEl;
        if (el?.paused && store.getState().isPlaying) {
          depsRef.current.setIsPlaying(false);
        }
      }, 800);

      depsRef.current.onInterruptionEnd?.(true);
    };

    const handlePause = () => {
      const el = depsRef.current.audioEl;
      if (!el) return;
      if (el.error) return;
      if (depsRef.current.isSwitchingSrcRef?.current) return;
      if (depsRef.current.loadingSongIdRef?.current != null) return;
      if (depsRef.current.ignorePauseRef?.current != null) return;
      if (el.ended) return;
      if (!store.getState().isPlaying) return;

      markInterrupted();
    };

    const handlePlay = () => {
      if (!interruptedRef.current) return;
      interruptedRef.current = false;
      wasPlayingBeforeRef.current = false;
      clearResumeTimer();
    };

    audioEl?.addEventListener('pause', handlePause);
    audioEl?.addEventListener('play', handlePlay);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        tryResume();
      }
    };
    const handleFocus = () => {
      tryResume();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearResumeTimer();
      audioEl?.removeEventListener('pause', handlePause);
      audioEl?.removeEventListener('play', handlePlay);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      interruptedRef.current = false;
      wasPlayingBeforeRef.current = false;
    };
  }, [enabled, audioEl, store]);

  return interruptedRef;
}
