import type { Dispatch, SetStateAction } from 'react';
import type {
  BufferedRange,
  MediaErrorReason,
  MediaEvent,
  SourceAdapterHandle,
} from '../../../types';
import { isDebug } from '../../../utils/const';
import { ERROR_MESSAGES, RATE_EPSILON } from '../constants';
import {
  isBufferedEqual,
  readBuffered,
  readTimeRanges,
} from '../utils/buffered';
import { mapMediaError } from '../utils/media';

export type EventHandlersDeps = {
  el: HTMLMediaElement;
  mountedRef: React.RefObject<boolean>;
  latestPropsRef: React.RefObject<{ playbackRate: number }>;
  seekingRef: React.RefObject<boolean>;
  isSwitchingSrcRef: React.RefObject<boolean>;
  ignoreErrorUntilRef: React.RefObject<number>;
  onErrorRef: React.RefObject<
    ((reason: MediaErrorReason, message: string) => void) | undefined
  >;
  onTimeUpdateRef: React.RefObject<((t: number) => void) | undefined>;
  onMediaEventRef: React.RefObject<((event: MediaEvent) => void) | undefined>;
  liveEdgeThresholdRef: React.RefObject<number>;
  adapterIsLiveRef: React.RefObject<boolean>;
  currentSourceHandleRef: React.RefObject<SourceAdapterHandle | null>;
  isAtLiveEdgeRef: React.RefObject<boolean>;
  liveEdgeTimeRef: React.RefObject<number>;
  setSeekable: Dispatch<SetStateAction<BufferedRange[]>>;
  setIsAtLiveEdge: Dispatch<SetStateAction<boolean>>;
  setPlaying: Dispatch<SetStateAction<boolean>>;
  setBuffering: Dispatch<SetStateAction<boolean>>;
  setCurrentTime: Dispatch<SetStateAction<number>>;
  setDuration: Dispatch<SetStateAction<number>>;
  setBuffered: Dispatch<SetStateAction<BufferedRange[]>>;
  setEnded: Dispatch<SetStateAction<boolean>>;
  setSeeking: Dispatch<SetStateAction<boolean>>;
  setIsLive: Dispatch<SetStateAction<boolean>>;
  setIsReady: Dispatch<SetStateAction<boolean>>;
  setVolumeState: Dispatch<SetStateAction<number>>;
  setMutedState: Dispatch<SetStateAction<boolean>>;
  setPlaybackRateState: Dispatch<SetStateAction<number>>;
};

export function bindEvents(deps: EventHandlersDeps): () => void {
  const {
    el,
    mountedRef,
    latestPropsRef,
    seekingRef,
    isSwitchingSrcRef,
    ignoreErrorUntilRef,
    onErrorRef,
    onTimeUpdateRef,
    onMediaEventRef,
    currentSourceHandleRef,
    liveEdgeThresholdRef,
    adapterIsLiveRef,
    isAtLiveEdgeRef,
    liveEdgeTimeRef,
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
  } = deps;

  const emitMediaEvent = (event: MediaEvent) => {
    onMediaEventRef.current?.(event);
  };

  // 直播判定只认两个源头：适配器声明 + duration 为 Infinity。
  // 不再依赖 isLiveRef（它是 isLive 状态的 effect 镜像，滞后一拍且与上面两个源头完全重复）。
  const updateLiveState = () => {
    if (!mountedRef.current) return;

    const seekRanges = readTimeRanges(el.seekable);
    setSeekable((prev) =>
      isBufferedEqual(prev, seekRanges) ? prev : seekRanges,
    );

    const live = adapterIsLiveRef.current || el.duration === Infinity;
    if (!live) {
      if (isAtLiveEdgeRef.current) {
        isAtLiveEdgeRef.current = false;
        setIsAtLiveEdge(false);
      }
      liveEdgeTimeRef.current = 0;
      return;
    }

    const adapterEdge = currentSourceHandleRef.current?.getLiveSyncPosition?.();
    let edge =
      typeof adapterEdge === 'number' && Number.isFinite(adapterEdge)
        ? adapterEdge
        : NaN;

    if (!Number.isFinite(edge)) {
      if (seekRanges.length > 0) {
        edge = seekRanges[seekRanges.length - 1].end;
      } else if (el.buffered.length > 0) {
        edge = el.buffered.end(el.buffered.length - 1);
      }
    }

    if (!Number.isFinite(edge)) return;

    liveEdgeTimeRef.current = edge;
    const offset = Math.max(0, edge - el.currentTime);
    const atEdge = offset <= liveEdgeThresholdRef.current;

    if (atEdge !== isAtLiveEdgeRef.current) {
      isAtLiveEdgeRef.current = atEdge;
      setIsAtLiveEdge(atEdge);
    }
  };

  const handlePlay = () => {
    if (!mountedRef.current) return;
    setPlaying(true);
    setEnded(false);
    emitMediaEvent({ type: 'play' });
  };

  const handlePause = () => {
    if (!mountedRef.current) return;
    setPlaying(false);
    setBuffering(false);

    // 切源导致的 pause 不当作业务暂停事件；ended 由 ended 事件表达
    if (!isSwitchingSrcRef.current && !el.ended) {
      emitMediaEvent({ type: 'pause' });
    }
  };

  const handleEnded = () => {
    if (!mountedRef.current) return;
    setPlaying(false);
    setEnded(true);
    setBuffering(false);
    emitMediaEvent({ type: 'ended' });
  };

  const handleTimeUpdate = () => {
    if (!mountedRef.current) return;
    if (!seekingRef.current && !isSwitchingSrcRef.current) {
      setCurrentTime(el.currentTime);
      onTimeUpdateRef.current?.(el.currentTime);
    }
    updateLiveState();
  };

  // 同时绑定 loadedmetadata 与 durationchange：两者都会带来新的时长/直播信息。
  // 直播判定优先级：适配器声明 > 有限时长(VOD) > Infinity(原生直播)。
  const handleDurationUpdate = () => {
    if (!mountedRef.current) return;

    const d = el.duration;
    let live = false;

    if (adapterIsLiveRef.current) {
      // 适配器声明直播优先，避免 HLS DVR duration 有限时误判成 VOD
      live = true;
      setIsLive(true);
      setDuration(0);
    } else if (Number.isFinite(d) && d > 0) {
      live = false;
      setIsLive(false);
      setDuration(d);
    } else {
      live = d === Infinity;
      setIsLive(live);
      setDuration(0);
    }

    updateLiveState();

    emitMediaEvent({
      type: 'durationchange',
      duration: live ? 0 : Number.isFinite(d) && d > 0 ? d : 0,
      isLive: live,
    });
  };

  const handleProgress = () => {
    if (!mountedRef.current) return;
    const ranges = readBuffered(el);
    setBuffered((prev) => (isBufferedEqual(prev, ranges) ? prev : ranges));
    updateLiveState();
  };

  const handleVolumeChange = () => {
    if (!mountedRef.current) return;
    setVolumeState(el.volume);
    setMutedState(el.muted);
    emitMediaEvent({
      type: 'volumechange',
      volume: el.volume,
      muted: el.muted,
    });
  };

  const handleRateChange = () => {
    if (!mountedRef.current) return;
    const expected = latestPropsRef.current.playbackRate;
    if (Math.abs(el.playbackRate - expected) > RATE_EPSILON) {
      el.defaultPlaybackRate = expected;
      el.playbackRate = expected;
    }
    setPlaybackRateState(expected);
    emitMediaEvent({
      type: 'ratechange',
      playbackRate: expected,
    });
  };

  const handleSeeking = () => {
    if (!mountedRef.current) return;
    setSeeking(true);
    emitMediaEvent({ type: 'seeking' });
  };

  const handleSeeked = () => {
    if (!mountedRef.current) return;
    setSeeking(false);
    setBuffering(false);
    updateLiveState();
    emitMediaEvent({
      type: 'seeked',
      currentTime: el.currentTime,
    });
  };

  const handleCanPlay = () => {
    if (!mountedRef.current) return;
    setIsReady(true);
    setBuffering(false);
    updateLiveState();
    emitMediaEvent({ type: 'canplay' });
  };

  const handleWaiting = () => {
    if (!mountedRef.current) return;
    setBuffering(true);
    emitMediaEvent({ type: 'waiting' });
  };

  const handlePlaying = () => {
    if (!mountedRef.current) return;
    setBuffering(false);
    emitMediaEvent({ type: 'playing' });
  };

  const handleError = () => {
    // 原生无 src 且无 MediaError（例如适配器通过 MSE 接管）时由适配器上报错误，
    // 避免与 hlsAdapter 的 emitError 重复；若存在真实 el.error 则继续处理。
    if (!el.getAttribute('src') && !el.error) return;

    const errCode = el.error?.code;
    const inGrace = Date.now() < ignoreErrorUntilRef.current;
    if (inGrace && errCode === 1) {
      if (isDebug) console.debug('[Media] 忽略切歌瞬时 abort');
      return;
    }

    if (!mountedRef.current) return;
    setBuffering(false);

    const code = mapMediaError(el);
    if (isDebug) {
      console.warn('[Media] 媒体错误', {
        reason: code,
        mediaErrorCode: errCode,
        networkState: el.networkState,
        readyState: el.readyState,
        src: el.getAttribute('src'),
        online: typeof navigator !== 'undefined' ? navigator.onLine : undefined,
      });
    }

    // onErrorRef 在 useMedia 中已包装：
    // 1) 先 emitMediaEvent({ type: 'error' })
    // 2) 再调用业务 onError
    onErrorRef.current?.(code, ERROR_MESSAGES[code]);
  };

  const handleEmptied = () => {
    if (!mountedRef.current) return;
    setDuration(0);
    setBuffered([]);
    setIsLive(false);
    setBuffering(false);
    setCurrentTime(0);
    setEnded(false);
    setPlaying(false);
    setIsReady(false);
    setSeekable([]);
    setIsAtLiveEdge(false);
    isAtLiveEdgeRef.current = false;
    liveEdgeTimeRef.current = 0;
    emitMediaEvent({ type: 'emptied' });
  };

  const bindings: Array<[string, EventListener]> = [
    ['play', handlePlay],
    ['pause', handlePause],
    ['ended', handleEnded],
    ['timeupdate', handleTimeUpdate],
    ['loadedmetadata', handleDurationUpdate],
    ['durationchange', handleDurationUpdate],
    ['progress', handleProgress],
    ['volumechange', handleVolumeChange],
    ['ratechange', handleRateChange],
    ['waiting', handleWaiting],
    ['playing', handlePlaying],
    ['seeking', handleSeeking],
    ['seeked', handleSeeked],
    ['canplay', handleCanPlay],
    ['error', handleError],
    ['emptied', handleEmptied],
  ];

  bindings.forEach(([ev, h]) => el.addEventListener(ev, h));

  return () => {
    bindings.forEach(([ev, h]) => el.removeEventListener(ev, h));
  };
}
