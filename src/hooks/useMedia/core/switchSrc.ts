import { type Dispatch, type SetStateAction } from 'react';

import type {
  BufferedRange,
  MediaErrorReason,
  SourceAdapter,
  SourceAdapterContext,
  SourceAdapterHandle,
  SourceType,
} from '../../../types';
import type { FadeController } from '../../../types/media/media-fade';
import { isDebug } from '../../../utils/const';
import {
  hasWebAudioGraph,
  isWebAudioUrlAllowed,
} from '../../../utils/webAudioGraph';
import {
  EXPECT_ABORT_MS,
  RATE_ENFORCE_EVENTS,
  RATE_ENFORCE_INTERVAL_MS,
  RATE_ENFORCE_TRIES,
  RATE_EPSILON,
  SWITCH_CANPLAY_FALLBACK_MS,
} from '../constants';
import { applyLatestProps, type LatestMediaProps } from '../utils/applyProps';
import { createHlsSourceAdapter } from '../utils/hlsAdapter';
import { resolvePreload, type PreloadMode } from '../utils/preload';

export type SwitchSrcDeps = {
  getEl: () => HTMLMediaElement | null;
  mountedRef: React.RefObject<boolean>;
  latestPropsRef: React.RefObject<LatestMediaProps>;
  preloadRef: React.RefObject<PreloadMode>;
  seekingRef: React.RefObject<boolean>;
  isSwitchingSrcRef: React.RefObject<boolean>;
  pendingCanPlayRef: React.RefObject<(() => void) | null>;
  switchTimerRef: React.RefObject<ReturnType<typeof setTimeout> | null>;
  rateEnforceCleanupRef: React.RefObject<(() => void) | null>;
  playPendingRef: React.RefObject<Promise<void> | null>;
  markExpectAbort: (ms?: number) => void;
  setSeeking: Dispatch<SetStateAction<boolean>>;
  setCurrentTime: Dispatch<SetStateAction<number>>;
  setDuration: Dispatch<SetStateAction<number>>;
  setBuffered: Dispatch<SetStateAction<BufferedRange[]>>;
  setEnded: Dispatch<SetStateAction<boolean>>;
  setPlaying: Dispatch<SetStateAction<boolean>>;
  setBuffering: Dispatch<SetStateAction<boolean>>;
  setIsLive: Dispatch<SetStateAction<boolean>>;
  setIsReady: Dispatch<SetStateAction<boolean>>;

  sourceAdapterRef: React.RefObject<SourceAdapter | undefined>;
  sourceTypeRef: React.RefObject<SourceType>;
  attachSeqRef: React.RefObject<number>;
  destroySourceRef: React.RefObject<(() => void) | null>;
  currentSourceHandleRef: React.RefObject<SourceAdapterHandle | null>;
  adapterIsLiveRef: React.RefObject<boolean>;
  hasSourceRef: React.RefObject<boolean>;
  onErrorRef: React.RefObject<
    ((reason: MediaErrorReason, message: string) => void) | undefined
  >;
  isAtLiveEdgeRef: React.RefObject<boolean>;
  liveEdgeTimeRef: React.RefObject<number>;
  setSeekable: Dispatch<SetStateAction<BufferedRange[]>>;
  setIsAtLiveEdge: Dispatch<SetStateAction<boolean>>;

  fadeController?: FadeController;
  /**
   * 已建 Web Audio 图的元素切到不兼容的跨域源时，重建媒体元素以降级
   * （新元素不建图，走原生输出：无淡入淡出 / 频谱，但不会静音）
   */
  recreateElement?: (nextSrc: string, autoPlay?: boolean) => void;
};

export type SwitchSrcOptions = {
  onSrcChange?: (src: string) => void;
};

export function createSwitcher(deps: SwitchSrcDeps) {
  const {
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
    fadeController,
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
  } = deps;

  // —— 选择源适配器（返回 undefined 表示走原生加载）——
  function pickAdapter(
    src: string,
    el: HTMLMediaElement,
  ): SourceAdapter | undefined {
    if (sourceAdapterRef.current) return sourceAdapterRef.current;

    const type = sourceTypeRef.current ?? 'auto';
    const isHlsUrl = /\.m3u8(\?|#|$)/i.test(src);
    if (type !== 'hls' && !(type === 'auto' && isHlsUrl)) return undefined;

    const canNative =
      typeof el.canPlayType === 'function' &&
      el.canPlayType('application/vnd.apple.mpegurl') !== '';

    // 强制 hls，或浏览器无法原生播 HLS（Safari 之外）时用 hls.js
    if (type === 'hls' || !canNative) return createHlsSourceAdapter();

    return undefined; // 原生可播 HLS（Safari）
  }

  return function switchSrcInternal(
    nextSrc: string,
    autoPlayOpt?: boolean,
    opts?: SwitchSrcOptions,
  ) {
    const el = getEl();
    if (!el) return;

    // 适配器路径（HLS.js/MSE）由适配器接管，元素 src 是 blob，不受媒体 CORS 限制；
    // 原生路径（含 Safari 原生 HLS）才需要判断。提前算一次，后面复用。
    const adapter = nextSrc ? pickAdapter(nextSrc, el) : undefined;

    // 已建图 + 原生路径 + 新源跨域且未开启 CORS：
    // MediaElementSource 不可撤销，继续复用该元素会静音，必须换新元素降级。
    if (
      nextSrc &&
      !adapter &&
      hasWebAudioGraph(el) &&
      !isWebAudioUrlAllowed(nextSrc, el.crossOrigin)
    ) {
      const wasPlaying = !el.paused && !el.ended;
      const shouldAutoPlay =
        autoPlayOpt !== undefined ? autoPlayOpt : wasPlaying;
      if (recreateElement) {
        recreateElement(nextSrc, shouldAutoPlay);
        return;
      }
      if (isDebug) {
        console.warn(
          '[Media] 已建图元素切到跨域且未开启 CORS 的源，将静音（未提供 recreateElement）',
        );
      }
    }

    // —— 1. 清理上一轮 ——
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

    // —— 2. 源引用复位 ——
    attachSeqRef.current += 1;
    const attachSeq = attachSeqRef.current;
    destroySourceRef.current?.();
    destroySourceRef.current = null;
    currentSourceHandleRef.current = null;
    hasSourceRef.current = false;
    adapterIsLiveRef.current = false;

    // —— 3. 判定续播意图 ——
    const wasPlaying = !el.paused && !el.ended;
    const shouldAutoPlay = autoPlayOpt !== undefined ? autoPlayOpt : wasPlaying;

    // —— 4. 停止旧源 + 复位 UI 状态 ——
    // 先暂停、后中断淡入淡出（不恢复 gain=1）：暂停后去咔哒尾巴仍在输出，
    // 此刻 gain 瞬跳 1 会把尾巴满增益放出形成爆音；gain 由后续
    // prepareFadeIn + fadeIn 恢复
    playPendingRef.current = null;
    el.pause();
    fadeController?.abortFade();
    markExpectAbort(EXPECT_ABORT_MS);
    isSwitchingSrcRef.current = true;

    setSeeking(false);
    seekingRef.current = false;

    el.removeAttribute('src');
    el.load();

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

    opts?.onSrcChange?.(nextSrc);

    // 清空源：直接收尾
    if (!nextSrc) {
      applyLatestProps(el, latestPropsRef.current);
      isSwitchingSrcRef.current = false;
      return;
    }

    // —— 5. 共享工具 ——
    const setLive = (live: boolean) => {
      adapterIsLiveRef.current = live;
      setIsLive(live);
      if (live) setDuration(0);
    };

    const applyHandle = (handle?: SourceAdapterHandle | void) => {
      const h = (handle ?? null) as SourceAdapterHandle | null;
      currentSourceHandleRef.current = h;
      destroySourceRef.current = h?.destroy ?? null;
      if (h && typeof h.isLive === 'boolean') setLive(h.isLive);
      hasSourceRef.current = true;
    };

    // 切歌后倍速纠偏：浏览器在切源过程中可能把 playbackRate 复位为 1
    const enforceRateAfterSwitch = () => {
      const enforce = () => {
        const cur = getEl();
        if (!cur || cur !== el) return;
        const expected = latestPropsRef.current.playbackRate;
        if (Math.abs(cur.playbackRate - expected) > RATE_EPSILON) {
          cur.defaultPlaybackRate = expected;
          cur.playbackRate = expected;
        }
      };
      enforce();

      const handlers: Array<() => void> = [];
      RATE_ENFORCE_EVENTS.forEach((ev) => {
        const h = () => enforce();
        handlers.push(h);
        el.addEventListener(ev, h, { once: true });
      });

      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        enforce();
        if (tries >= RATE_ENFORCE_TRIES) clearInterval(timer);
      }, RATE_ENFORCE_INTERVAL_MS);

      return () => {
        handlers.forEach((h, i) =>
          el.removeEventListener(RATE_ENFORCE_EVENTS[i], h),
        );
        clearInterval(timer);
      };
    };

    // 统一用 hasSourceRef 判定（适配器路径 el.src 为空，不能依赖 el.src）
    const tryAutoPlay = () => {
      if (!shouldAutoPlay || !hasSourceRef.current) {
        isSwitchingSrcRef.current = false;
        return;
      }

      applyLatestProps(el, latestPropsRef.current);

      // 切歌后的自动播放同样需要淡入，避免新歌突兀开始
      // （abortFade 不恢复 gain=1：避免去咔哒尾巴被满增益放出形成爆音）
      fadeController?.abortFade();
      fadeController?.prepareFadeIn();

      // 淡入挂在 'playing'（真实出声时刻），避免缓冲期结束前淡入已完成、
      // 首采样以满增益砸出爆音（慢源 / HLS 常见）
      const onPlaying = () => fadeController?.fadeIn();
      el.addEventListener('playing', onPlaying, { once: true });

      el.play()
        .catch((e: DOMException) => {
          el.removeEventListener('playing', onPlaying);
          fadeController?.cancel();

          if (!mountedRef.current) return;
          if (e.name === 'NotAllowedError') {
            if (isDebug) console.warn('[Media] 切歌自动播放被拦截');
            setPlaying(false);
          } else if (e.name !== 'AbortError') {
            if (isDebug) console.warn('切歌自动播放失败', e);
            setPlaying(false);
          }
        })
        .finally(() => {
          // 无论成功失败，等 play 落定后再复位，外部意图同步在此之前仍被拦截
          isSwitchingSrcRef.current = false;
        });
    };

    const handleCanPlayForSwitch = () => {
      el.removeEventListener('canplay', handleCanPlayForSwitch);
      if (pendingCanPlayRef.current === handleCanPlayForSwitch) {
        pendingCanPlayRef.current = null;
      }
      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }
      tryAutoPlay();
    };

    // 源可用后：应用属性 + 倍速纠偏 + 等可播以自动播放
    const afterAttach = () => {
      if (attachSeq !== attachSeqRef.current) return;

      applyLatestProps(el, latestPropsRef.current);
      rateEnforceCleanupRef.current = enforceRateAfterSwitch();

      // 已经能播（如缓存命中）：直接尝试
      if (el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        tryAutoPlay();
        return;
      }

      // 否则等 canplay，或超时兜底
      pendingCanPlayRef.current = handleCanPlayForSwitch;
      el.addEventListener('canplay', handleCanPlayForSwitch, { once: true });
      switchTimerRef.current = setTimeout(() => {
        switchTimerRef.current = null;
        tryAutoPlay();
      }, SWITCH_CANPLAY_FALLBACK_MS);
    };

    // —— 6. 统一预加载 ——
    el.preload = resolvePreload(preloadRef.current, shouldAutoPlay);

    // ============ 适配器路径（HLS 等：源由适配器接管，不直接给 el.src 赋值）============
    if (adapter) {
      let adapterFailed = false;
      const ctx: SourceAdapterContext = {
        setLive,
        emitError: (code, message) => {
          adapterFailed = true;
          onErrorRef.current?.(code, message ?? 'source adapter error');
        },
      };

      let res: SourceAdapterHandle | void | Promise<SourceAdapterHandle | void>;
      try {
        res = adapter(el, nextSrc, ctx);
      } catch (err) {
        isSwitchingSrcRef.current = false;
        onErrorRef.current?.('MEDIA_ERR_SRC_NOT_SUPPORTED', String(err));
        return;
      }

      const attach = (handle?: SourceAdapterHandle | void) => {
        if (attachSeq !== attachSeqRef.current || el !== getEl()) {
          (handle as SourceAdapterHandle | undefined)?.destroy?.();
          return;
        }

        // 适配器已明确报错（hls.js 未安装 / 不支持 HLS 等）：不要误判为有源
        if (adapterFailed) {
          isSwitchingSrcRef.current = false;
          return;
        }

        applyHandle(handle);
        afterAttach();
      };

      if (res && typeof (res as Promise<unknown>).then === 'function') {
        (res as Promise<SourceAdapterHandle | void>)
          .then(attach)
          .catch((err) => {
            if (attachSeq !== attachSeqRef.current) return;
            isSwitchingSrcRef.current = false;
            onErrorRef.current?.('MEDIA_ERR_SRC_NOT_SUPPORTED', String(err));
          });
      } else {
        attach(res as SourceAdapterHandle | void);
      }
      return;
    }

    el.src = nextSrc;
    el.load();
    hasSourceRef.current = true;
    afterAttach();
  };
}
