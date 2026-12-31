import type { Dispatch, SetStateAction } from 'react';
import { useCallback, useRef } from 'react';
import type { MediaEvent, SourceAdapterHandle } from '../../../types';
import type { FadeController } from '../../../types/media/media-fade';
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
  /** 媒体事件出口（与 bindEvents 同源）：autoplayBlocked 等内部事件经此上报 */
  emitMediaEvent: (event: MediaEvent) => void;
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
    emitMediaEvent,
    setPlaying,
    setCurrentTime,
    setPlaybackRateState,
    setPreservesPitchState,
  } = deps;

  // 防止 isPlayingIntent / useIntentAlign 等触发重复暂停淡出
  const pausePendingRef = useRef(false);

  // autoPlayBlocked 去重：同一播放周期内（真实出声前）只上报一次——
  // 意图对账 / 自动接播反复重试 play() 时避免业务收到重复提示与埋点
  const autoplayBlockedReportedRef = useRef(false);

  const pauseImmediate = useCallback(() => {
    pausePendingRef.current = false;
    playTokenRef.current += 1;
    playPendingRef.current = null;
    getEl()?.pause();
    // 只中断淡入淡出、不恢复 gain：暂停后浏览器去咔哒尾巴仍在输出，
    // 此刻 gain 瞬跳回 1 会把尾巴满增益放出形成爆音（切歌时尤为明显）；
    // gain 由下一次 play 的 prepareFadeIn + fadeIn 恢复
    fadeController?.abortFade();
  }, [fadeController, getEl, playPendingRef, playTokenRef]);

  const play = useCallback(() => {
    const el = getEl();
    if (!el || !hasSourceRef.current) return Promise.resolve();
    if (playPendingRef.current) return playPendingRef.current;

    // 已在播放：无操作，避免重复淡入打断进行中的播放
    if (!el.paused) return Promise.resolve();

    if (el.ended) el.currentTime = 0;
    applyLatestProps(el, latestPropsRef.current);

    pausePendingRef.current = false;

    // 中断正在进行的淡出，准备从 0 淡入（不恢复 gain=1，避免瞬跳爆音）
    fadeController?.abortFade();
    fadeController?.prepareFadeIn();

    const token = ++playTokenRef.current;

    // 淡入挂在 'playing'（真实出声时刻）而非 play promise：
    // 网络慢时 200ms 渐变若从 play 落定起算，会在音频数据到达前结束，
    // 首采样以满增益砸出爆音；同时复位拦截标记（真实出声 = 新播放周期）
    const onPlaying = () => {
      autoplayBlockedReportedRef.current = false;
      fadeController?.fadeIn();
    };
    el.addEventListener('playing', onPlaying, { once: true });

    const p = el
      .play()
      .catch((e: DOMException) => {
        // 播放失败：移除监听并恢复 gain，避免静音
        el.removeEventListener('playing', onPlaying);
        fadeController?.cancel();
        if (!mountedRef.current) return;
        if (e.name === 'NotAllowedError') {
          // 上报给上层：回退播放意图 + 转发业务事件 autoPlayBlocked。
          // 去重：意图对账等路径可能反复重试 play()，同一播放周期
          //（真实出声前）只报一次，真实出声后由 onPlaying 复位
          if (!autoplayBlockedReportedRef.current) {
            autoplayBlockedReportedRef.current = true;
            console.warn('[Media] 浏览器策略拦截了播放');
            emitMediaEvent({ type: 'autoPlayBlocked' });
          }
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

      if (target === undefined) {
        const adapterTarget =
          currentSourceHandleRef.current?.seekToLiveEdge?.();
        if (
          typeof adapterTarget === 'number' &&
          Number.isFinite(adapterTarget)
        ) {
          target = adapterTarget;
        }
      }

      if (target === undefined) {
        if (el.seekable.length > 0) {
          target = el.seekable.end(el.seekable.length - 1);
        } else if (el.buffered.length > 0) {
          target = el.buffered.end(el.buffered.length - 1);
        }
      }

      if (target === undefined || !Number.isFinite(target)) return false;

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
