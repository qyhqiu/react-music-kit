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
  IMediaPlayerReturnProps,
  IUseMediaOptions,
  MediaElementOf,
  MediaEqConfig,
  MediaErrorReason,
  MediaType,
  SourceAdapterHandle,
  SourceType,
} from '../../types';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../../types';
import type { EqController } from '../../types/media/media-eq';
import type { FadeController } from '../../types/media/media-fade';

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
import { createEqController, type EqBandSpec } from './core/eqController';
import { createFadeController } from './core/fadeController';
import { createSwitcher } from './core/switchSrc';
import { useMountedRef } from './refs/useMounted';
import { applyLatestProps, type LatestMediaProps } from './utils/applyProps';
import { resolveContainer } from './utils/container';
import { clamp01, classifyMediaError, normalizeRate } from './utils/media';
import { resolvePreload } from './utils/preload';

/** 三段快捷频段（缺省形态：低音 / 中音 / 高音） */
const EQ_TONE_BANDS: EqBandSpec[] = [
  { type: 'lowshelf', frequency: 100, gain: 0 },
  { type: 'peaking', frequency: 1000, gain: 0, q: 0.7 },
  { type: 'highshelf', frequency: 10000, gain: 0 },
];

/**
 * 解析均衡器频段（三级优先级）：
 * `bands`（任意频段）> `preset`（内置预设展开为标准 10 段）> 三段快捷。
 */
function resolveEqBands(eqConfig: MediaEqConfig | undefined): EqBandSpec[] {
  if (eqConfig?.bands?.length) {
    return eqConfig.bands.map((b) => ({
      type: 'peaking' as const,
      frequency: b.frequency,
      gain: b.gain ?? 0,
      q: b.q,
    }));
  }
  if (eqConfig?.preset) {
    return EQ_PRESETS[eqConfig.preset].map((gain, i) => ({
      type: 'peaking' as const,
      frequency: EQ_FREQUENCIES[i],
      gain,
    }));
  }
  const toneGains = [
    eqConfig?.bassGain ?? 0,
    eqConfig?.midGain ?? 0,
    eqConfig?.trebleGain ?? 0,
  ];
  return EQ_TONE_BANDS.map((band, i) => ({ ...band, gain: toneGains[i] }));
}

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
  curve: fadeCurve = 'linear',
  eq,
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
      curve: fadeCurve,
    });
  }

  useEffect(() => {
    fadeControllerRef.current?.updateConfig({
      enabled: enableFade,
      fadeInDuration,
      fadeOutDuration,
      switchFadeOutDuration,
      curve: fadeCurve,
    });
  }, [
    enableFade,
    fadeInDuration,
    fadeOutDuration,
    switchFadeOutDuration,
    fadeCurve,
  ]);

  // —— 均衡器控制器（三段快捷 / 预设 / 任意频段；未启用不建图，与淡入淡出共享 Web Audio 图） ——
  const eqControllerRef = useRef<EqController | null>(null);
  if (!eqControllerRef.current) {
    eqControllerRef.current = createEqController({
      enabled: eq?.enabled ?? false,
      bands: resolveEqBands(eq),
    });
  }

  useEffect(() => {
    eqControllerRef.current?.updateConfig({
      enabled: eq?.enabled ?? false,
      bands: resolveEqBands(eq),
    });
  }, [
    eq?.enabled,
    eq?.bands,
    eq?.preset,
    eq?.bassGain,
    eq?.midGain,
    eq?.trebleGain,
  ]);

  useEffect(() => {
    onMediaEventRef.current = onMediaEvent;
  }, [onMediaEvent]);

  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  // 统一错误出口：原生元素错误与 adapter 错误都走这里
  useEffect(() => {
    onErrorRef.current = (reason, message) => {
      const { category, recoverable } = classifyMediaError(reason);
      onMediaEventRef.current?.({
        type: 'error',
        code: reason,
        category,
        recoverable,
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

  // —— 已建图元素切到不兼容跨域源时的「重建媒体元素」降级 ——
  // MediaElementSource 不可撤销：继续复用原元素必然静音，重建新元素后
  // 首次建图预判不通过 → 不建图 → 原生输出（无淡入淡出 / 频谱，但不会静音）
  const [elementGeneration, setElementGeneration] = useState(0);
  const recreateStateRef = useRef<{
    src: string;
    time: number;
    autoPlay: boolean;
  } | null>(null);

  const recreateElement = useCallback(
    (nextSrc: string, autoPlay?: boolean) => {
      const el = elRef.current;
      if (!el) return;
      const time = Number.isFinite(el.currentTime) ? el.currentTime : 0;
      const shouldAutoPlay =
        autoPlay !== undefined ? autoPlay : !el.paused && !el.ended;
      recreateStateRef.current = {
        src: nextSrc,
        time,
        autoPlay: shouldAutoPlay,
      };
      // 同步对外 src 状态与 srcchange 事件（重建后的 init 会再设一次同值）
      emitSrcChange(nextSrc);
      setElementGeneration((n) => n + 1);
    },
    [emitSrcChange],
  );

  // —— 初始化与事件绑定 ——
  useEffect(() => {
    const recreate = recreateStateRef.current;
    recreateStateRef.current = null;
    const effectiveInitialSrc = recreate?.src ?? initialSrc;

    const isHlsUrl = /\.m3u8(\?|#|$)/i.test(effectiveInitialSrc ?? '');
    const useCustomSource =
      Boolean(sourceAdapterRef.current) ||
      sourceTypeRef.current === 'hls' ||
      (sourceTypeRef.current === 'auto' && isHlsUrl);

    const effectiveInitialPreload = resolvePreload(preload, autoPlay);

    const created = createMediaElement({
      tag: mediaType,
      useH5Tag,
      crossOrigin,
      src: useCustomSource ? undefined : effectiveInitialSrc,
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
    // 绑定均衡器元素（启用时插入滤波链；无图 / CORS 不满足时静默直通）
    eqControllerRef.current?.bindElement(el);

    setSrcState(effectiveInitialSrc ?? '');
    lastAssignedSrcRef.current = useCustomSource
      ? ''
      : (effectiveInitialSrc ?? '');

    // 重建降级：等元数据就绪后恢复旧位置，并按续播意图决定是否继续播放
    if (recreate && recreate.time > 0) {
      const restorePosition = () => {
        if (mountedRef.current && elRef.current === el) {
          try {
            el.currentTime = recreate.time;
          } catch {
            /* metadata 未就绪时忽略，仅重置为 0 */
          }
        }
      };
      if (el.readyState >= HTMLMediaElement.HAVE_METADATA) {
        restorePosition();
      } else {
        el.addEventListener('loadedmetadata', restorePosition, { once: true });
      }
    }

    // 首次自动播放兜底
    let autoplayTimer: ReturnType<typeof setTimeout> | null = null;
    let playInitialForAutoplay: (() => void) | null = null;
    const shouldTryAutoPlay =
      (autoPlay && effectiveInitialSrc && !useCustomSource) ||
      Boolean(recreate?.autoPlay);
    if (shouldTryAutoPlay) {
      let hasPlayed = false;
      playInitialForAutoplay = () => {
        if (hasPlayed || !el || !el.paused) return;
        hasPlayed = true;
        if (autoplayTimer) {
          clearTimeout(autoplayTimer);
          autoplayTimer = null;
        }
        applyLatestProps(el, latestPropsRef.current);

        // 首次自动播放也走淡入（abortFade 不恢复 gain=1，避免瞬跳爆音）
        fadeControllerRef.current?.abortFade();
        fadeControllerRef.current?.prepareFadeIn();

        // 淡入挂在 'playing'（真实出声时刻），避免慢源首采样满增益爆音
        const onPlaying = () => fadeControllerRef.current?.fadeIn();
        el.addEventListener('playing', onPlaying, { once: true });

        el.play().catch((e: DOMException) => {
          el.removeEventListener('playing', onPlaying);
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
      eqControllerRef.current?.destroy();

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
  }, [mediaType, useH5Tag, crossOrigin, elementGeneration]);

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
        recreateElement,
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
      // 先暂停、后中断淡入淡出（不恢复 gain=1，避免去咔哒尾巴爆音）
      el.pause();
      fadeControllerRef.current?.abortFade();
      resetSourceRefs();
      playPendingRef.current = null;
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
    emitMediaEvent: (event) => onMediaEventRef.current?.(event),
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
