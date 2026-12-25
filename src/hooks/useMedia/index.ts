import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type {
  BufferedRange,
  FadeController,
  IMediaPlayerReturnProps,
  IUseMediaOptions,
  MediaElementOf,
  MediaErrorReason,
  MediaType,
  SourceAdapterHandle,
  SourceType,
} from '../../types';

import { useControls } from './api/useControls';
import { usePropSync } from './api/usePropSync';
import {
  DESTROY_ABORT_MS,
  EXPECT_ABORT_MS,
  FIRST_AUTOPLAY_FALLBACK_MS,
  LIVE_SEEKABLE_MIN_SPAN_S,
} from './constants';
import { bindEvents } from './core/bindEvents';
import { createMediaElement } from './core/createMediaElement';
import { createFadeController } from './core/fadeController';
import { createSwitcher } from './core/switchSrc';
import { useMountedRef } from './refs/useMounted';
import { applyLatestProps, type LatestMediaProps } from './utils/applyProps';
import { resolveContainer } from './utils/container';
import { clamp01, normalizeRate } from './utils/media';
import { resolvePreload } from './utils/preload';

/**
 * 通用媒体层 hook —— audio / video 共用。
 *
 * 职责：元素创建与生命周期、事件绑定、props 同步、切源流程、直播/DVR、
 * 源适配器（HLS 等）、淡入淡出与命令式控制。
 */
export function useMedia<T extends MediaType>({
  mediaType,
  useH5Tag,
  container,
  crossOrigin,
  src: initialSrc,
  autoPlay = false,
  loop = false,
  preload = 'auto',
  sourceAdapter,
  sourceType = 'auto',
  liveEdgeThreshold = 5,
  volume = 1,
  muted = false,
  playbackRate = 1,
  preservesPitch = true,
  enableFade = false,
  fadeInDuration = 200,
  fadeOutDuration = 150,
  switchFadeOutDuration = 80,
  onTimeUpdate,
  onMediaEvent,
}: IUseMediaOptions<T>): IMediaPlayerReturnProps<MediaElementOf<T>> {
  const [mediaEl, setMediaEl] = useState<MediaElementOf<T> | null>(null);
  const elRef = useRef<MediaElementOf<T> | null>(null);
  const getEl = useCallback(() => elRef.current, []);

  const [isReady, setIsReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState<BufferedRange[]>([]);
  const [ended, setEnded] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [src, setSrcState] = useState(initialSrc ?? '');
  const [volumeState, setVolumeState] = useState(clamp01(volume));
  const [mutedState, setMutedState] = useState(muted);
  const [playbackRateState, setPlaybackRateState] = useState(
    normalizeRate(playbackRate),
  );
  const [preservesPitchState, setPreservesPitchState] =
    useState(preservesPitch);

  const sourceAdapterRef = useRef(sourceAdapter);
  const sourceTypeRef = useRef<SourceType>(sourceType);
  const liveEdgeThresholdRef = useRef(liveEdgeThreshold);

  const attachSeqRef = useRef(0);
  const destroySourceRef = useRef<(() => void) | null>(null);
  const currentSourceHandleRef = useRef<SourceAdapterHandle | null>(null);
  const adapterIsLiveRef = useRef(false);
  const hasSourceRef = useRef(false);
  const isAtLiveEdgeRef = useRef(false);
  const liveEdgeTimeRef = useRef(0);

  const [seekable, setSeekable] = useState<BufferedRange[]>([]);
  const [isAtLiveEdge, setIsAtLiveEdge] = useState(false);

  const mountedRef = useMountedRef();
  const onMediaEventRef = useRef(onMediaEvent);
  const onErrorRef = useRef<
    ((reason: MediaErrorReason, message: string) => void) | undefined
  >(undefined);
  const onTimeUpdateRef = useRef(onTimeUpdate);

  // —— 淡入淡出控制器 ——
  const fadeControllerRef = useRef<FadeController | null>(null);
  if (!fadeControllerRef.current) {
    fadeControllerRef.current = createFadeController({
      enabled: enableFade,
      fadeInDuration,
      fadeOutDuration,
      switchFadeOutDuration,
    });
  }

  useEffect(() => {
    fadeControllerRef.current?.updateConfig({
      enabled: enableFade,
      fadeInDuration,
      fadeOutDuration,
      switchFadeOutDuration,
    });
  }, [enableFade, fadeInDuration, fadeOutDuration, switchFadeOutDuration]);

  useEffect(() => {
    onMediaEventRef.current = onMediaEvent;
  }, [onMediaEvent]);

  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  // 统一错误出口：原生元素错误与 adapter 错误都走这里
  useEffect(() => {
    onErrorRef.current = (reason, message) => {
      onMediaEventRef.current?.({
        type: 'error',
        code: reason,
        message,
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sourceAdapterRef.current = sourceAdapter;
  }, [sourceAdapter]);

  useEffect(() => {
    sourceTypeRef.current = sourceType;
  }, [sourceType]);

  useEffect(() => {
    liveEdgeThresholdRef.current = liveEdgeThreshold;
  }, [liveEdgeThreshold]);

  const latestPropsRef = useRef<LatestMediaProps>({
    volume: clamp01(volume),
    muted,
    playbackRate: normalizeRate(playbackRate),
    preservesPitch,
  });

  const preloadRef = useRef<'none' | 'metadata' | 'auto'>(preload);
  useEffect(() => {
    preloadRef.current = preload;
  }, [preload]);

  const isLiveRef = useRef(isLive);
  useEffect(() => void (isLiveRef.current = isLive), [isLive]);

  const seekingRef = useRef(false);
  useEffect(() => void (seekingRef.current = seeking), [seeking]);

  const isSwitchingSrcRef = useRef(false);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rateEnforceCleanupRef = useRef<(() => void) | null>(null);
  const lastAssignedSrcRef = useRef<string>(initialSrc ?? '');
  const pendingCanPlayRef = useRef<(() => void) | null>(null);
  const ignoreErrorUntilRef = useRef(0);
  const markExpectAbort = useCallback((ms = EXPECT_ABORT_MS) => {
    ignoreErrorUntilRef.current = Date.now() + ms;
  }, []);
  const playPendingRef = useRef<Promise<void> | null>(null);
  const playTokenRef = useRef(0);

  // 清理当前源适配器与源相关引用（切空源 / 卸载 / 重建元素共用）
  const resetSourceRefs = useCallback(() => {
    attachSeqRef.current += 1;
    destroySourceRef.current?.();
    destroySourceRef.current = null;
    currentSourceHandleRef.current = null;
    hasSourceRef.current = false;
    adapterIsLiveRef.current = false;
  }, []);

  const emitSrcChange = useCallback((nextSrc: string) => {
    const prevSrc = lastAssignedSrcRef.current;
    if (prevSrc !== nextSrc) {
      onMediaEventRef.current?.({
        type: 'srcchange',
        src: nextSrc,
        prevSrc,
      });
    }
    setSrcState(nextSrc);
    lastAssignedSrcRef.current = nextSrc;
  }, []);

  // —— 初始化与事件绑定 ——
  useEffect(() => {
    const isHlsUrl = /\.m3u8(\?|#|$)/i.test(initialSrc ?? '');
    const useCustomSource =
      Boolean(sourceAdapterRef.current) ||
      sourceTypeRef.current === 'hls' ||
      (sourceTypeRef.current === 'auto' && isHlsUrl);

    const effectiveInitialPreload = resolvePreload(preload, autoPlay);

    const created = createMediaElement({
      tag: mediaType,
      useH5Tag,
      crossOrigin,
      src: useCustomSource ? undefined : initialSrc,
      preload: effectiveInitialPreload,
    });
    if (!created) return;
    const { el, useH5Tag: attachedToDom } = created;
    hasSourceRef.current = Boolean(el.getAttribute('src'));

    el.autoplay = false; // autoPlay 完全由代码控制（避免与 tryAutoPlay 双写）
    el.loop = loop;
    applyLatestProps(el, latestPropsRef.current);

    const unbind = bindEvents({
      el,
      mountedRef,
      latestPropsRef,
      seekingRef,
      isSwitchingSrcRef,
      ignoreErrorUntilRef,
      onErrorRef,
      onTimeUpdateRef,
      currentSourceHandleRef,
      liveEdgeThresholdRef,
      adapterIsLiveRef,
      isAtLiveEdgeRef,
      liveEdgeTimeRef,
      onMediaEventRef,
      setPlaying,
      setBuffering,
      setCurrentTime,
      setDuration,
      setBuffered,
      setEnded,
      setSeeking,
      setIsLive,
      setIsReady,
      setVolumeState,
      setMutedState,
      setPlaybackRateState,
      setSeekable,
      setIsAtLiveEdge,
    });

    elRef.current = el as MediaElementOf<T>;
    setMediaEl(el as MediaElementOf<T>);
    setPreservesPitchState(latestPropsRef.current.preservesPitch);

    // 绑定淡入淡出元素（懒创建 AudioContext / GainNode / MediaElementSource）
    fadeControllerRef.current?.bindElement(el);

    setSrcState(initialSrc ?? '');
    lastAssignedSrcRef.current = useCustomSource ? '' : (initialSrc ?? '');

    // 首次自动播放兜底
    let autoplayTimer: ReturnType<typeof setTimeout> | null = null;
    let playInitialForAutoplay: (() => void) | null = null;
    if (autoPlay && initialSrc && !useCustomSource) {
      let hasPlayed = false;
      playInitialForAutoplay = () => {
        if (hasPlayed || !el || !el.paused) return;
        hasPlayed = true;
        if (autoplayTimer) {
          clearTimeout(autoplayTimer);
          autoplayTimer = null;
        }
        applyLatestProps(el, latestPropsRef.current);

        // 首次自动播放也走淡入
        fadeControllerRef.current?.cancel();
        fadeControllerRef.current?.prepareFadeIn();

        el.play()
          .then(() => {
            fadeControllerRef.current?.fadeIn();
          })
          .catch((e: DOMException) => {
            fadeControllerRef.current?.cancel();
            if (!mountedRef.current) return;
            if (e.name === 'NotAllowedError') {
              console.warn('[useMedia] 首次自动播放被拦截');
              setPlaying(false);
            } else if (e.name !== 'AbortError') {
              console.warn('首次自动播放失败', e);
            }
          });
      };
      if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        playInitialForAutoplay();
      } else {
        el.addEventListener('canplay', playInitialForAutoplay, { once: true });
        autoplayTimer = setTimeout(
          playInitialForAutoplay,
          FIRST_AUTOPLAY_FALLBACK_MS,
        );
      }
    }

    return () => {
      fadeControllerRef.current?.cancel();
      fadeControllerRef.current?.bindElement(null);

      elRef.current = null;
      unbind();
      // 销毁当前源适配器，作废异步 attach
      resetSourceRefs();
      if (pendingCanPlayRef.current) {
        el.removeEventListener('canplay', pendingCanPlayRef.current);
        pendingCanPlayRef.current = null;
      }
      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }
      if (rateEnforceCleanupRef.current) {
        rateEnforceCleanupRef.current();
        rateEnforceCleanupRef.current = null;
      }
      if (autoplayTimer) {
        clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }
      if (playInitialForAutoplay) {
        el.removeEventListener('canplay', playInitialForAutoplay);
        playInitialForAutoplay = null;
      }
      playPendingRef.current = null;

      try {
        el.pause();
      } catch {
        /* 防御 */
      }

      if (attachedToDom) {
        if (el.parentNode) el.parentNode.removeChild(el);
      } else {
        markExpectAbort(DESTROY_ABORT_MS);
        el.removeAttribute('src');
        el.load();
      }

      setMediaEl(null);
      setIsReady(false);
      setPlaying(false);
      setBuffering(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaType, useH5Tag, crossOrigin]);

  // —— 容器挂载 ——
  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const node = resolveContainer(container);
    if (node && el.parentNode !== node) {
      node.appendChild(el);
    }
  });

  // —— props 同步 ——
  usePropSync({
    getEl,
    latestPropsRef,
    setPreservesPitchState,
    autoPlay,
    loop,
    preload,
    volume,
    muted,
    playbackRate,
    preservesPitch,
  });

  // —— 切源器 ——
  const switchSrcInternal = useMemo(
    () =>
      createSwitcher({
        getEl,
        mountedRef,
        latestPropsRef,
        preloadRef,
        seekingRef,
        isSwitchingSrcRef,
        pendingCanPlayRef,
        switchTimerRef,
        rateEnforceCleanupRef,
        playPendingRef,
        isAtLiveEdgeRef,
        liveEdgeTimeRef,
        attachSeqRef,
        destroySourceRef,
        currentSourceHandleRef,
        hasSourceRef,
        adapterIsLiveRef,
        sourceAdapterRef,
        sourceTypeRef,
        onErrorRef,
        fadeController: fadeControllerRef.current ?? undefined,
        markExpectAbort,
        setSeeking,
        setCurrentTime,
        setDuration,
        setBuffered,
        setEnded,
        setPlaying,
        setBuffering,
        setIsLive,
        setIsReady,
        setSeekable,
        setIsAtLiveEdge,
      }),
    [getEl, markExpectAbort],
  );

  // —— 响应外部 src 变化 ——
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if ((initialSrc ?? '') === lastAssignedSrcRef.current) return;

    if (!initialSrc) {
      fadeControllerRef.current?.cancel();
      resetSourceRefs();
      playPendingRef.current = null;
      el.pause();
      markExpectAbort(EXPECT_ABORT_MS);
      setSeeking(false);
      seekingRef.current = false;
      el.removeAttribute('src');
      el.load();
      applyLatestProps(el, latestPropsRef.current);
      setCurrentTime(0);
      setDuration(0);
      setBuffered([]);
      setEnded(false);
      setPlaying(false);
      setBuffering(false);
      setIsLive(false);
      setIsReady(false);
      setSeekable([]);
      setIsAtLiveEdge(false);
      isAtLiveEdgeRef.current = false;
      liveEdgeTimeRef.current = 0;
      emitSrcChange('');
      return;
    }

    switchSrcInternal(initialSrc, autoPlay, {
      onSrcChange: (s) => {
        emitSrcChange(s);
      },
    });
  }, [
    initialSrc,
    autoPlay,
    switchSrcInternal,
    markExpectAbort,
    resetSourceRefs,
    emitSrcChange,
  ]);

  const reload = useCallback(
    (autoPlayOpt?: boolean) => {
      const current = src;
      if (!current) return false;

      switchSrcInternal(current, autoPlayOpt, {
        onSrcChange: (s) => {
          emitSrcChange(s);
        },
      });
      return true;
    },
    [src, switchSrcInternal, emitSrcChange],
  );

  const canSeek = useMemo(() => {
    const hasRanges = seekable.length > 0;
    const span = hasRanges
      ? seekable[seekable.length - 1].end - seekable[0].start
      : 0;
    const hasDvr = span > LIVE_SEEKABLE_MIN_SPAN_S;

    if (isLive) return hasDvr;
    return duration > 0 || hasRanges;
  }, [isLive, duration, seekable]);

  // —— 命令式 API ——
  const controls = useControls({
    getEl,
    mountedRef,
    latestPropsRef,
    playPendingRef,
    playTokenRef,
    isLiveRef,
    hasSourceRef,
    currentSourceHandleRef,
    fadeController: fadeControllerRef.current ?? undefined,
    setPlaying,
    setCurrentTime,
    setPlaybackRateState,
    setPreservesPitchState,
  });

  const setSrc = useCallback(
    (next: string, autoPlayOpt?: boolean) => {
      switchSrcInternal(next, autoPlayOpt, {
        onSrcChange: (s) => {
          emitSrcChange(s);
        },
      });
    },
    [switchSrcInternal, emitSrcChange],
  );

  return {
    // ==================== 标准公开 API ====================
    mediaEl,
    isReady,
    src,
    paused: !playing,
    playing,
    currentTime,
    duration,
    buffering,
    buffered,
    ended,
    isLive,
    seeking,
    volume: volumeState,
    muted: mutedState,
    playbackRate: playbackRateState,
    preservesPitch: preservesPitchState,

    seekable,
    isAtLiveEdge,
    canSeek,

    // 操作指令 API
    play: controls.play,
    pause: controls.pause,
    pauseImmediate: controls.pauseImmediate,
    togglePlay: controls.togglePlay,
    seek: controls.seek,
    fastSeek: controls.fastSeek,
    setSrc,
    setVolume: controls.setVolume,
    setPlaybackRate: controls.setPlaybackRate,
    setPreservesPitch: controls.setPreservesPitch,
    mute: controls.mute,
    unmute: controls.unmute,
    toggleMute: controls.toggleMute,
    seekToLiveEdge: controls.seekToLiveEdge,
    reload,

    // 内部协调位（供上层 Hook 只读使用）
    internalRefs: {
      isSwitchingSrcRef,
      fadeController: fadeControllerRef.current ?? undefined,
    },
  };
}
