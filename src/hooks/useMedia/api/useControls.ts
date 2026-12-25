import type { Dispatch, SetStateAction } from 'react';
import { useCallback, useRef } from 'react';
import type { FadeController, SourceAdapterHandle } from '../../../types';
import { LIVE_SEEKABLE_MIN_SPAN_S } from '../constants';
import { applyLatestProps, type LatestMediaProps } from '../utils/applyProps';
import { clamp01, normalizeRate } from '../utils/media';
import { applyPreservesPitch } from '../utils/pitch';

/** 是否存在可回看的时间窗（DVR）。纯直播无 DVR 时禁止拖动与改倍速。 */
function hasDvr(el: HTMLMediaElement): boolean {
  const ranges = el.seekable;
  if (!ranges || ranges.length === 0) return false;
  return (
    ranges.end(ranges.length - 1) - ranges.start(0) > LIVE_SEEKABLE_MIN_SPAN_S
  );
}

export type ControlsDeps = {
  getEl: () => HTMLMediaElement | null;
  mountedRef: React.RefObject<boolean>;
  latestPropsRef: React.RefObject<LatestMediaProps>;
  playPendingRef: React.RefObject<Promise<void> | null>;
  playTokenRef: React.RefObject<number>;
  isLiveRef: React.RefObject<boolean>;
  hasSourceRef: React.RefObject<boolean>;
  currentSourceHandleRef: React.RefObject<SourceAdapterHandle | null>;
  fadeController?: FadeController;
  setPlaying: Dispatch<SetStateAction<boolean>>;
  setCurrentTime: Dispatch<SetStateAction<number>>;
  setPlaybackRateState: Dispatch<SetStateAction<number>>;
  setPreservesPitchState: Dispatch<SetStateAction<boolean>>;
};

export function useControls(deps: ControlsDeps) {
  const {
    getEl,
    mountedRef,
    latestPropsRef,
    playPendingRef,
    playTokenRef,
    isLiveRef,
    hasSourceRef,
    currentSourceHandleRef,
    fadeController,
    setPlaying,
    setCurrentTime,
    setPlaybackRateState,
    setPreservesPitchState,
  } = deps;

  // 防止 isPlayingIntent / useIntentAlign 等触发重复暂停淡出
  const pausePendingRef = useRef(false);

  const pauseImmediate = useCallback(() => {
    pausePendingRef.current = false;
    fadeController?.cancel();
    playTokenRef.current += 1;
    playPendingRef.current = null;
    getEl()?.pause();
  }, [fadeController, getEl, playPendingRef, playTokenRef]);

  const play = useCallback(() => {
    const el = getEl();
    if (!el || !hasSourceRef.current) return Promise.resolve();
    if (playPendingRef.current) return playPendingRef.current;
    if (el.ended) el.currentTime = 0;
    applyLatestProps(el, latestPropsRef.current);

    pausePendingRef.current = false;

    // 取消正在进行的淡出，准备从 0 淡入
    fadeController?.cancel();
    fadeController?.prepareFadeIn();

    const token = ++playTokenRef.current;
    const p = el
      .play()
      .then(() => {
        // 播放成功后再淡入，避免 play 被拦截时还做渐变
        fadeController?.fadeIn();
      })
      .catch((e: DOMException) => {
        // 播放失败恢复 gain，避免静音
        fadeController?.cancel();
        if (!mountedRef.current) return;
        if (e.name === 'NotAllowedError') {
          console.warn('[Media] 浏览器策略拦截了播放');
        } else if (e.name !== 'AbortError') {
          console.warn('播放失败', e);
        }
        setPlaying(false);
      })
      .finally(() => {
        if (playTokenRef.current === token) {
          playPendingRef.current = null;
        }
      });
    playPendingRef.current = p;
    return p;
  }, [
    fadeController,
    getEl,
    hasSourceRef,
    mountedRef,
    latestPropsRef,
    pausePendingRef,
    playPendingRef,
    playTokenRef,
    setPlaying,
  ]);

  const pause = useCallback(() => {
    const el = getEl();
    if (!el || el.paused) return;
    if (pausePendingRef.current) return;

    if (fadeController?.isEnabled()) {
      pausePendingRef.current = true;
      fadeController.pauseWithFadeOut(() => {
        pausePendingRef.current = false;
        playTokenRef.current += 1;
        playPendingRef.current = null;
        getEl()?.pause();
      });
      return;
    }

    pauseImmediate();
  }, [
    fadeController,
    getEl,
    pauseImmediate,
    pausePendingRef,
    playPendingRef,
    playTokenRef,
  ]);

  const togglePlay = useCallback(() => {
    const el = getEl();
    if (!el || !hasSourceRef.current) return;
    if (el.paused) play();
    else pause();
  }, [getEl, hasSourceRef, play, pause]);

  const doSeek = useCallback(
    (time: number, useFast: boolean) => {
      const el = getEl();
      if (!el || !hasSourceRef.current) return;

      const ranges = el.seekable;
      if (ranges && ranges.length > 0) {
        const start = ranges.start(0);
        const end = ranges.end(ranges.length - 1);
        if (isLiveRef.current && end - start <= LIVE_SEEKABLE_MIN_SPAN_S)
          return;
        const t = Math.max(start, Math.min(time, end));
        if (useFast && typeof el.fastSeek === 'function') el.fastSeek(t);
        else el.currentTime = t;
        if (mountedRef.current) setCurrentTime(t);
        return;
      }

      if (isLiveRef.current) return;

      const max =
        Number.isFinite(el.duration) && el.duration > 0 ? el.duration : time;
      const t = Math.max(0, Math.min(time, max));
      if (useFast && typeof el.fastSeek === 'function') el.fastSeek(t);
      else el.currentTime = t;
      if (mountedRef.current) setCurrentTime(t);
    },
    [getEl, hasSourceRef, isLiveRef, mountedRef, setCurrentTime],
  );

  const seek = useCallback((time: number) => doSeek(time, false), [doSeek]);
  const fastSeek = useCallback((time: number) => doSeek(time, true), [doSeek]);

  const seekToLiveEdge = useCallback(
    (autoPlay = true) => {
      const el = getEl();
      if (!el || !hasSourceRef.current) return false;

      let target: number | undefined;

      // 优先取无副作用的 getLiveSyncPosition，再回退到适配器的 seekToLiveEdge（含副作用）
      const syncPos = currentSourceHandleRef.current?.getLiveSyncPosition?.();
      if (typeof syncPos === 'number' && Number.isFinite(syncPos)) {
        target = syncPos;
      }

      if (target == null) {
        const adapterTarget =
          currentSourceHandleRef.current?.seekToLiveEdge?.();
        if (
          typeof adapterTarget === 'number' &&
          Number.isFinite(adapterTarget)
        ) {
          target = adapterTarget;
        }
      }

      if (target == null) {
        if (el.seekable.length > 0) {
          target = el.seekable.end(el.seekable.length - 1);
        } else if (el.buffered.length > 0) {
          target = el.buffered.end(el.buffered.length - 1);
        }
      }

      if (target == null || !Number.isFinite(target)) return false;

      if (el.seekable.length > 0) {
        const start = el.seekable.start(0);
        const end = el.seekable.end(el.seekable.length - 1);
        target = Math.max(start, Math.min(target, end));
      }

      el.currentTime = target;
      if (mountedRef.current) setCurrentTime(target);
      if (autoPlay && el.paused) play();

      return true;
    },
    [
      getEl,
      hasSourceRef,
      currentSourceHandleRef,
      mountedRef,
      setCurrentTime,
      play,
    ],
  );

  const setVolume = useCallback(
    (v: number) => {
      const el = getEl();
      if (!el) return;
      const next = clamp01(v);
      latestPropsRef.current = { ...latestPropsRef.current, volume: next };
      el.volume = next;
      if (next > 0 && el.muted) {
        latestPropsRef.current = { ...latestPropsRef.current, muted: false };
        el.muted = false;
      }
    },
    [getEl, latestPropsRef],
  );

  const setPlaybackRate = useCallback(
    (rate: number) => {
      const el = getEl();
      if (!el || !hasSourceRef.current) return;
      // 纯直播（无 DVR）不允许改倍速
      if (isLiveRef.current && !hasDvr(el)) return;

      const next = normalizeRate(rate);
      latestPropsRef.current = {
        ...latestPropsRef.current,
        playbackRate: next,
      };
      try {
        el.defaultPlaybackRate = next;
        el.playbackRate = next;
      } catch {
        /* detach 忽略 */
      }
      if (mountedRef.current) setPlaybackRateState(next);
    },
    [
      getEl,
      hasSourceRef,
      latestPropsRef,
      isLiveRef,
      mountedRef,
      setPlaybackRateState,
    ],
  );

  const setPreservesPitch = useCallback(
    (v: boolean) => {
      const el = getEl();
      if (!el) return;
      latestPropsRef.current = { ...latestPropsRef.current, preservesPitch: v };
      applyPreservesPitch(el, v);
      if (mountedRef.current) setPreservesPitchState(v);
    },
    [getEl, latestPropsRef, mountedRef, setPreservesPitchState],
  );

  const mute = useCallback(() => {
    const el = getEl();
    if (!el) return;
    latestPropsRef.current = { ...latestPropsRef.current, muted: true };
    el.muted = true;
  }, [getEl, latestPropsRef]);

  const unmute = useCallback(() => {
    const el = getEl();
    if (!el) return;
    latestPropsRef.current = { ...latestPropsRef.current, muted: false };
    el.muted = false;
  }, [getEl, latestPropsRef]);

  const toggleMute = useCallback(() => {
    const el = getEl();
    if (!el) return;
    const next = !el.muted;
    latestPropsRef.current = { ...latestPropsRef.current, muted: next };
    el.muted = next;
  }, [getEl, latestPropsRef]);

  return {
    play,
    pause,
    pauseImmediate,
    togglePlay,
    seek,
    fastSeek,
    setVolume,
    setPlaybackRate,
    setPreservesPitch,
    mute,
    unmute,
    toggleMute,
    seekToLiveEdge,
  };
}
