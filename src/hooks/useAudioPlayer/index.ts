import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';

import { useStore } from 'zustand';
import {
  selectCurrentSong,
  selectPlayList,
  selectVolume,
} from '../../selectors';
import {
  registerController,
  unregisterController,
} from '../../store/controller/core';
import {
  acquirePlayerPhysicalStore,
  getOrCreatePlayerPhysicalStore,
  releasePlayerPhysicalStore,
} from '../../store/physical/core';
import {
  acquirePlayerStore,
  getOrCreatePlayerStore,
  releasePlayerStore,
} from '../../store/player/core';
import {
  acquirePlaybackTimeStore,
  getOrCreatePlaybackTimeStore,
  releasePlaybackTimeStore,
} from '../../store/time/core';
import type {
  IPlayerProps,
  IPlayerReturnProps,
  MediaEvent,
  PlayerSnapshot,
  RestoreSnapshotOptions,
  SongItem,
} from '../../types';
import { useAudio } from '../useAudio';

import { classifyMediaError } from '../useMedia/utils/media';
import { usePlayerActions } from './actions/usePlayerActions';
import {
  removePreloadCache,
  type PreloadCache,
  type PreloadPromiseMap,
} from './effects/preloadCache';
import { useAudioInterruption } from './effects/useAudioInterruption';
import { useBatchStateSync } from './effects/useBatchStateSync';
import { useControllerRegister } from './effects/useControllerRegister';
import { useDefaultPlayList } from './effects/useDefaultPlayList';
import { useEndedHandler } from './effects/useEndedHandler';
import { useFullPhysicalSync } from './effects/useFullPhysicalSync';
import { useIntentAlign } from './effects/useIntentAlign';
import { useLoadSong } from './effects/useLoadSong';
import { useMediaSession } from './effects/useMediaSession';
import { useNetworkRecovery } from './effects/useNetworkRecovery';
import { usePlayedEvent } from './effects/usePlayedEvent';
import { usePlayerEvents } from './effects/usePlayerEvents';
import { usePreloadNext } from './effects/usePreloadNext';
import { useRafTimeSync } from './effects/useRafTimeSync';
import { useResetOnEmpty } from './effects/useResetOnEmpty';
import { useVolumeSync } from './effects/useVolumeSync';
import { useWakeLock } from './effects/useWakeLock';
import { useLoadRefs } from './refs/useLoadRefs';

/**
 * 注意：audioId 视为实例生命周期内不变。
 * 若业务需要动态切换 audioId，请通过 <Comp key={audioId} ... /> 重挂载，
 * 否则 refs / 预加载缓存 / 控制器注册等仍绑定旧实例，可能产生状态污染。
 */
export const useAudioPlayer = (props: IPlayerProps): IPlayerReturnProps => {
  const {
    service,
    defaultPlayList = [],
    h5 = false,
    autoPlay = false,
    preload = 'auto',
    timeScale = 15,
    onLoadError,
    onEvent,
    onPlay: onPlayProp,
    onPause: onPauseProp,
    onEnded: onEndedProp,
    onSeek: onSeekProp,
    onSongChange,
    onModeChange,
    audioId = '__default__',
    behaviors = {},
  } = props;

  const {
    fade,
    eq,
    interruption,
    mediaSession,
    preloadNext,
    network,
    wakeLock,
    history,
  } = behaviors;

  const enableWakeLock = wakeLock?.enabled ?? false;
  const enableMediaSession = mediaSession?.enabled ?? false;
  const enableNetworkRecovery = network?.enableNetworkRecovery ?? true;
  const loadRetry = network?.loadRetry;

  const enableFade = fade?.enabled ?? false;
  const fadeInDuration = fade?.fadeInDuration ?? 200;
  const fadeOutDuration = fade?.fadeOutDuration ?? 150;
  const switchFadeOutDuration = fade?.switchFadeOutDuration ?? 80;
  const fadeCurve = fade?.curve ?? 'linear';

  const playerStore = getOrCreatePlayerStore(audioId);
  const timeStore = getOrCreatePlaybackTimeStore(audioId);

  const refs = useLoadRefs();

  useEffect(() => {
    refs.loadTokenRef.current += 1;
    refs.loadedSongIdRef.current = null;
    refs.loadingSongIdRef.current = null;
    refs.lastUserSwitchAtRef.current = 0;
    refs.lastEndedSwitchAtRef.current = 0;
  }, [audioId, refs]);

  const {
    setIsPlaying,
    setCurrentPlayingSongId,
    setVolume: setStoreVolume,
    addToPlaylist,
    addSongsAndPlay,
    clearPlaylist,
    switchToPlaylistSong,
    removeFromPlaylist,
    insertToPlaylist,
    movePlaylistSong,
    replacePlaylist,
  } = playerStore.getState();

  const { batchUpdate } = getOrCreatePlayerPhysicalStore(audioId).getState();

  const playMode = useStore(playerStore, (s) => s.playMode);
  const currentSong = useStore(playerStore, selectCurrentSong);
  const playList = useStore(playerStore, selectPlayList);
  const storeVolume = useStore(playerStore, selectVolume);
  const isPlayingIntent = useStore(playerStore, (s) => s.isPlaying);

  const currentSongRef = useRef(currentSong);
  currentSongRef.current = currentSong;

  const initialVolume = useMemo(
    () => playerStore.getState().volume ?? 0.3,
    [playerStore, audioId],
  );

  const mediaEventRef = useRef<(event: MediaEvent) => void>(() => {});

  // 预加载缓存与进行中的预加载请求（每个 audioId 独立）
  const preloadCacheRef = useRef<PreloadCache>(new Map());
  const preloadingPromisesRef = useRef<PreloadPromiseMap>(new Map());

  useDefaultPlayList(defaultPlayList, audioId);

  const recoveringRef = useRef(false);

  const audio = useAudio({
    ...props,
    h5,
    autoPlay,
    preload,
    volume: initialVolume,
    loop: playMode === 'single',
    enableFade,
    fadeInDuration,
    fadeOutDuration,
    switchFadeOutDuration,
    curve: fadeCurve,
    eq,
    onMediaEvent: (event) => {
      if (event.type === 'error') {
        console.error(event.message ?? '播放失败，请稍后重试');

        // 仅当 URL 本身坏掉（格式 / 内容）才清理预加载缓存；
        // 网络类错误保留缓存——离线恢复依赖复用缓存 URL
        if (event.category === 'source' || event.category === 'decode') {
          const song = currentSongRef.current;
          if (song) {
            removePreloadCache(preloadCacheRef.current, song.id);
          }
        }

        // 错误时立即暂停，不走淡出
        audio.pauseImmediate?.();

        if (event.recoverable && enableNetworkRecovery) {
          recoveringRef.current = true;
        } else {
          recoveringRef.current = false;
          setIsPlaying(false);
        }
      }

      mediaEventRef.current(event);
    },
  });

  const {
    audioEl,
    isReady,
    playing,
    currentTime,
    duration,
    buffering,
    buffered,
    ended,
    isLive,
    seeking,
    volume,
    muted,
    playbackRate,
    preservesPitch,
    internalRefs,
    mute,
    unmute,
    play,
    pause,
    pauseImmediate,
    seek,
    fastSeek,
    setAudioSrc,
    setVolume,
    setPlaybackRate,
    toggleMute,
    reloadSource,
  } = audio;

  useEffect(() => {
    if (isReady) {
      recoveringRef.current = false;
    }
  }, [isReady, currentSong?.id]);

  useEffect(() => {
    if (!isPlayingIntent) {
      recoveringRef.current = false;
    }
  }, [isPlayingIntent]);

  // 列表变化时清理不再存在于列表中的缓存条目
  useEffect(() => {
    if (!playList.length) {
      preloadCacheRef.current.clear();
      preloadingPromisesRef.current.clear();
      return;
    }
    const validIds = new Set(playList.map((s) => s.id));
    for (const id of Array.from(preloadCacheRef.current.keys())) {
      if (!validIds.has(id)) {
        preloadCacheRef.current.delete(id);
      }
    }
  }, [playList]);

  // 统一生命周期事件：状态驱动 + 底层媒体事件合并
  const { emit, handleMediaEvent } = usePlayerEvents({
    playing,
    ended,
    currentSong,
    playMode,
    onEvent,
    onPlay: onPlayProp,
    onPause: onPauseProp,
    onEnded: onEndedProp,
    onSeek: onSeekProp,
    onSongChange,
    onModeChange,
  });
  // 有效播放判定 → emit played（阈值可经 behaviors.history 配置，默认 30s / 0.3）
  usePlayedEvent(history, {
    currentSong,
    playing,
    isReady,
    isLive,
    currentTime,
    duration,
    isSwitchingSrcRef: internalRefs.isSwitchingSrcRef,
    emit,
  });

  useLayoutEffect(() => {
    mediaEventRef.current = handleMediaEvent;
  }, [handleMediaEvent]);

  useVolumeSync({ storeVolume, volume, setVolume, setStoreVolume });

  useResetOnEmpty({ playListLength: playList.length, setPlaybackRate });

  const setCurrentTimeBySeconds = timeStore.getState().setCurrentTimeBySeconds;
  const resetTime = timeStore.getState().reset;

  useEffect(() => {
    resetTime();
  }, [currentSong?.id, resetTime]);

  useRafTimeSync({ audioEl, playing, setCurrentTimeBySeconds });

  const pendingResumeRef = useRef<{ songId: number; time: number } | null>(
    null,
  );

  // ===== 快照读写（进度记忆 / 恢复上次播放 / 跨端同步；持久化由业务负责） =====
  const getSnapshot = useCallback((): PlayerSnapshot => {
    const state = playerStore.getState();
    return {
      playList: state.playList,
      currentSongId: state.currentPlayingSongId,
      playMode: state.playMode,
      currentTime: audioEl?.currentTime ?? 0,
      volume,
      muted,
      playbackRate,
      shuffleOrder: state.shuffleOrder,
      shuffleIndex: state.shuffleIndex,
    };
  }, [playerStore, audioEl, volume, muted, playbackRate]);

  const restoreSnapshot = useCallback(
    (snapshot: Partial<PlayerSnapshot>, opts?: RestoreSnapshotOptions) => {
      const { autoPlay = false, restoreTime = true } = opts ?? {};

      // 1. 列表替换（addToPlaylist 在无有效当前歌曲时自动选中第一首）
      if (snapshot.playList) {
        clearPlaylist();
        addToPlaylist(snapshot.playList);
      }

      // 2. 定位歌曲：currentSong 变化 → 走正常 loadSong 流程（fade/切源/预加载自动）
      if (snapshot.currentSongId !== undefined) {
        setCurrentPlayingSongId(snapshot.currentSongId);
      }

      // 3. 播放模式 + 洗牌恢复（随机模式完整恢复播放顺序）
      if (snapshot.playMode !== undefined) {
        const state = playerStore.getState();
        state.setPlayMode(snapshot.playMode);
        if (snapshot.playMode === 'random' && snapshot.shuffleOrder) {
          state.restoreShuffle(
            snapshot.shuffleOrder,
            snapshot.shuffleIndex ?? -1,
          );
        }
      }

      // 4. 进度：挂 pending，isReady 后由现有 effect 自动 seek（网络慢也正确恢复）
      if (
        restoreTime &&
        snapshot.currentTime !== undefined &&
        snapshot.currentTime > 0 &&
        snapshot.currentSongId !== undefined &&
        snapshot.currentSongId !== null
      ) {
        pendingResumeRef.current = {
          songId: snapshot.currentSongId,
          time: snapshot.currentTime,
        };
      }

      // 5. 音量 / 静音 / 倍速
      if (snapshot.volume !== undefined) {
        setVolume(snapshot.volume);
      }
      if (snapshot.muted !== undefined) {
        if (snapshot.muted) mute();
        else unmute();
      }
      if (snapshot.playbackRate !== undefined) {
        setPlaybackRate(snapshot.playbackRate);
      }

      // 6. 自动播放（useIntentAlign 接管意图对齐）
      if (autoPlay) {
        setIsPlaying(true);
      }
    },
    [
      clearPlaylist,
      addToPlaylist,
      setCurrentPlayingSongId,
      playerStore,
      setVolume,
      mute,
      unmute,
      setPlaybackRate,
      setIsPlaying,
    ],
  );

  const handleLoadError = useCallback(
    (song: SongItem, error: unknown, attempts: number) => {
      pendingResumeRef.current = null;

      const message =
        error instanceof Error ? error.message : '获取播放地址失败';
      const code =
        message === '无播放地址'
          ? 'MEDIA_ERR_SRC_NOT_SUPPORTED'
          : 'MEDIA_ERR_NETWORK';
      const { category, recoverable } = classifyMediaError(code);

      emit({
        type: 'error',
        code,
        category,
        recoverable,
        message,
        song,
      });

      onLoadError?.(song, error, attempts);
    },
    [emit, onLoadError],
  );

  // 预加载依赖缓存：缓存禁用时预加载自动禁用

  // 取链阶段事件回调：useCallback 稳定引用——若内联创建，loadSong 每次 render
  // 都是新函数，对账 effect 随之每次执行；空列表时反复 setAudioSrc('') →
  // el.load() → 'emptied' → setSeekable([]) 新数组 → 无限循环（Maximum update depth）
  const handleLoadStart = useCallback(
    (song: SongItem) => {
      emit({ type: 'loading', song });
    },
    [emit],
  );

  const handleLoadRetry = useCallback(
    (song: SongItem, attempt: number, error: unknown) => {
      emit({ type: 'retry', song, attempt, error });
    },
    [emit],
  );

  const handleLoadSuccess = useCallback(
    (song: SongItem, url: string) => {
      emit({ type: 'loaded', song, url });
    },
    [emit],
  );

  const loadSong = useLoadSong(
    {
      service,
      retry: loadRetry,
      onLoadError: handleLoadError,
      onLoadStart: handleLoadStart,
      onLoadRetry: handleLoadRetry,
      onLoadSuccess: handleLoadSuccess,
      preloadNext,
    },
    {
      audioEl,
      currentSong,
      playList,
      isPlayingIntent,
      pause: pauseImmediate,
      fadeOut: internalRefs.fadeController?.fadeOut,
      switchFadeOutDuration,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef: refs.loadTokenRef,
      loadedSongIdRef: refs.loadedSongIdRef,
      loadingSongIdRef: refs.loadingSongIdRef,
      preloadCacheRef,
      preloadingPromisesRef,
    },
    playerStore,
  );

  // 预加载下一首（当前曲进度到达阈值后提前解析下一首 URL）
  usePreloadNext(
    { preloadNext, crossOrigin: props.crossOrigin },
    {
      store: playerStore,
      currentSongId: currentSong?.id ?? null,
      currentTime,
      duration,
      playing,
      isReady,
      isLive,
      playMode,
      service,
      cacheRef: preloadCacheRef,
      preloadingPromisesRef,
      loadingSongIdRef: refs.loadingSongIdRef,
      loadedSongIdRef: refs.loadedSongIdRef,
      isSwitchingSrcRef: internalRefs.isSwitchingSrcRef,
    },
  );

  // 切歌后清理不属于当前歌曲的待恢复进度
  useEffect(() => {
    const pending = pendingResumeRef.current;
    if (pending && pending.songId !== currentSong?.id) {
      pendingResumeRef.current = null;
    }
  }, [currentSong?.id]);

  // 新源就绪后：回到记录的位置，之后由 useIntentAlign 按当前意图恢复播放
  useEffect(() => {
    const pending = pendingResumeRef.current;
    if (!pending) return;
    if (currentSong?.id !== pending.songId) {
      pendingResumeRef.current = null;
      return;
    }
    if (!isReady) return;
    if (isLive) {
      pendingResumeRef.current = null;
      return;
    }

    if (pending.time > 0) {
      seek(pending.time);
    }
    pendingResumeRef.current = null;
  }, [isReady, currentSong?.id, isLive, seek]);

  useNetworkRecovery({
    enabled: enableNetworkRecovery,
    store: playerStore,
    audioEl,
    pause: pauseImmediate,
    setIsPlaying,
    pauseOnOffline: false,
    reloadOnOnline: true,
    recoverOnAudioError: true,
    maxRecoverAttempts: 3,
    recoverCooldownMs: 3000,
    reload: () => {
      if (!currentSong) {
        return reloadSource(true);
      }

      // 不清理缓存：离线时缓存 URL 是唯一可用的取链来源，
      // 保留缓存才能让「断网 → 恢复联网 → 自动续播」链路走通；
      // 坏 URL 的清理由媒体错误处理（SRC_NOT_SUPPORTED / DECODE）
      // 与 useLoadSong 的 service 失败路径负责。
      const timeFromEl =
        audioEl && Number.isFinite(audioEl.currentTime)
          ? audioEl.currentTime
          : 0;
      const timeFromStore = timeStore.getState().currentTimeMs / 1000;
      const time = timeFromEl > 0 ? timeFromEl : timeFromStore;

      if (!isLive && time > 0) {
        pendingResumeRef.current = {
          songId: currentSong.id,
          time,
        };
      } else {
        pendingResumeRef.current = null;
      }

      return loadSong(currentSong);
    },
  });

  const interruptedRef = useAudioInterruption(interruption, {
    audioEl,
    store: playerStore,
    pause: pauseImmediate,
    play,
    setIsPlaying,
    isSwitchingSrcRef: internalRefs.isSwitchingSrcRef,
    loadingSongIdRef: refs.loadingSongIdRef,
    ignorePauseRef: pendingResumeRef,
  });

  useIntentAlign({
    audioEl,
    isReady,
    currentSong,
    isPlayingIntent,
    play,
    pause,
    loadedSongIdRef: refs.loadedSongIdRef,
    loadingSongIdRef: refs.loadingSongIdRef,
    isSwitchingSrcRef: internalRefs.isSwitchingSrcRef,
    isInterruptedRef: interruptedRef,
    isRecoveringRef: recoveringRef,
  });

  const actions = usePlayerActions(
    {
      audioEl,
      play,
      pause,
      seek,
      setIsPlaying,
      setCurrentPlayingSongId,
      timeScale,
      loadingSongIdRef: refs.loadingSongIdRef,
      loadedSongIdRef: refs.loadedSongIdRef,
      lastUserSwitchAtRef: refs.lastUserSwitchAtRef,
    },
    playerStore,
  );

  useEndedHandler(
    {
      ended,
      pause: pauseImmediate,
      seek,
      play,
      setIsPlaying,
      setCurrentPlayingSongId,
      loadedSongIdRef: refs.loadedSongIdRef,
      lastEndedSwitchAtRef: refs.lastEndedSwitchAtRef,
    },
    playerStore,
  );

  useWakeLock(playing, enableWakeLock);

  const onSeek = useCallback(
    (seconds: number) => {
      actions.onSeek(seconds);
      emit({
        type: 'seek',
        time: seconds,
        song: currentSongRef.current,
      });
    },
    [actions.onSeek, emit],
  );

  const onSeekForward = useCallback(() => {
    if (!audioEl) return;
    actions.onSeekForward();
    emit({
      type: 'seek',
      time: audioEl.currentTime,
      song: currentSongRef.current,
    });
  }, [actions.onSeekForward, audioEl, emit]);

  const onSeekBackward = useCallback(() => {
    if (!audioEl) return;
    actions.onSeekBackward();
    emit({
      type: 'seek',
      time: audioEl.currentTime,
      song: currentSongRef.current,
    });
  }, [actions.onSeekBackward, audioEl, emit]);

  const onMediaSessionSeek = useCallback(
    (time: number) => {
      seek(time);
      emit({
        type: 'seek',
        time,
        song: currentSongRef.current,
      });
    },
    [seek, emit],
  );

  const onMediaSessionFastSeek = useCallback(
    (time: number) => {
      fastSeek(time);
      emit({
        type: 'seek',
        time,
        song: currentSongRef.current,
      });
    },
    [fastSeek, emit],
  );

  useMediaSession({
    enabled: enableMediaSession,
    currentSong,
    playing,
    currentTime,
    duration,
    playbackRate,
    isLive,
    onPlay: actions.onPlay,
    onPause: actions.onPause,
    onStop: () => {
      // 停止：暂停 + 回到开头 + 同步意图为暂停
      actions.onPause();
      if (!isLive) {
        seek(0);
      }
    },
    onPrev: actions.playPrev,
    onNext: actions.playNext,
    onSeek: onMediaSessionSeek,
    onFastSeek: onMediaSessionFastSeek,
    onSeekForward,
    onSeekBackward,
    getArtwork: mediaSession?.getArtwork,
  });

  useBatchStateSync({ duration, playing, isReady, batchUpdate });
  useFullPhysicalSync({ audio, batchUpdate });

  const handleVolumeChange = useCallback(
    (v: number) => {
      setStoreVolume(v);
      setVolume(v);
    },
    [setStoreVolume, setVolume],
  );

  const controllerMethods = {
    playNext: actions.playNext,
    playPrev: actions.playPrev,
    onSwitchPlayMode: actions.onSwitchPlayMode,
    onSeek,
    onSeekForward,
    onSeekBackward,
    onTogglePlay: actions.onTogglePlay,
    onPlay: actions.onPlay,
    onPause: actions.onPause,
    onVolumeChange: handleVolumeChange,
    onRateChange: setPlaybackRate,
    onToggleMute: toggleMute,
    mute,
    unmute,
    addToPlaylist,
    addSongsAndPlay,
    clearPlaylist,
    switchToPlaylistSong,
    removeFromPlaylist,
    insertToPlaylist,
    movePlaylistSong,
    replacePlaylist,
  };

  useControllerRegister(
    audioId,
    controllerMethods,
    registerController,
    unregisterController,
  );

  // 实例生命周期：挂载 acquire（引用计数 +1），卸载先复位内容再 release
  // ——计数归零时从模块级 Map 删除实例，避免长生命周期页面反复挂载不同
  // audioId 造成 store 实例泄漏（订阅方 hooks 走 getOrCreate，不计入计数，
  // 播放器重新挂载会创建新实例，订阅方随渲染自动切换）
  useEffect(() => {
    acquirePlayerStore(audioId);
    acquirePlayerPhysicalStore(audioId);
    acquirePlaybackTimeStore(audioId);

    return () => {
      // 先复位非持久化内容，再释放引用
      getOrCreatePlayerPhysicalStore(audioId).getState().reset();
      getOrCreatePlaybackTimeStore(audioId).getState().reset();
      pendingResumeRef.current = null;
      preloadCacheRef.current.clear();
      preloadingPromisesRef.current.clear();

      releasePlaybackTimeStore(audioId);
      releasePlayerPhysicalStore(audioId);
      releasePlayerStore(audioId);
    };
  }, [audioId]);

  return {
    audioEl,
    getSnapshot,
    restoreSnapshot,
    playList,
    duration,
    playing,
    volume,
    currentSong,
    playMode,
    currentTime,
    isReady,
    muted,
    buffering,
    buffered,
    ended,
    isLive,
    seeking,
    preservesPitch,
    playbackRate,
    mute,
    unmute,
    ...actions,
    onSeek,
    onSeekForward,
    onSeekBackward,
    onVolumeChange: handleVolumeChange,
    onRateChange: setPlaybackRate,
    onToggleMute: toggleMute,
    addToPlaylist,
    addSongsAndPlay,
    clearPlaylist,
    switchToPlaylistSong,
    removeFromPlaylist,
    insertToPlaylist,
    movePlaylistSong,
    replacePlaylist,
  };
};
