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
import { getOrCreatePlayerPhysicalStore } from '../../store/physical/core';
import { getOrCreatePlayerStore } from '../../store/player/core';
import { getOrCreatePlaybackTimeStore } from '../../store/time/core';
import type {
  IPlayerProps,
  IPlayerReturnProps,
  MediaEvent,
  SongItem,
} from '../../types';
import { useAudio } from '../useAudio';

import { usePlayerActions } from './actions/usePlayerActions';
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
import { usePlayerEvents } from './effects/usePlayerEvents';
import { useRafTimeSync } from './effects/useRafTimeSync';
import { useResetOnEmpty } from './effects/useResetOnEmpty';
import { useVolumeSync } from './effects/useVolumeSync';
import { useWakeLock } from './effects/useWakeLock';
import { useLoadRefs } from './refs/useLoadRefs';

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
    // 业务行为开关：与底层媒体配置解耦（统一挂 behaviors 下）
    behaviors = {},
  } = props;

  const {
    enableWakeLock = false,
    enableMediaSession = false,
    enableNetworkRecovery = true,
    enableAudioInterruption = true,
    resumeOnInterruptionEnd = false,
    onInterruptionStart,
    onInterruptionEnd,
    loadRetry,
    enableFade = false,
    fadeInDuration = 200,
    fadeOutDuration = 150,
    switchFadeOutDuration = 80,
  } = behaviors;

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
    onMediaEvent: (event) => {
      if (event.type === 'error') {
        console.error(event.message ?? '播放失败，请稍后重试');

        const recoverable =
          event.code === 'MEDIA_ERR_NETWORK' ||
          event.code === 'MEDIA_ERR_SRC_NOT_SUPPORTED';

        // 错误时立即暂停，不走淡出
        audio.pauseImmediate?.();

        if (recoverable && enableNetworkRecovery) {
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

  // layout effect 保证在 useAudio 的 passive effect 触发媒体事件前完成桥接
  useLayoutEffect(() => {
    mediaEventRef.current = handleMediaEvent;
  }, [handleMediaEvent]);

  useVolumeSync({ storeVolume, volume, setVolume, setStoreVolume });

  useResetOnEmpty({ playListLength: playList.length, setPlaybackRate });

  const setCurrentTimeBySeconds = timeStore.getState().setCurrentTimeBySeconds;
  const resetTime = timeStore.getState().reset;

  // 监听切歌（currentSong?.id 变化时），强制重置高精度时间 store
  useEffect(() => {
    resetTime();
  }, [currentSong?.id, resetTime]);

  useRafTimeSync({ audioEl, playing, setCurrentTimeBySeconds });

  // 断网/错误恢复时记录：songId + 进度
  const pendingResumeRef = useRef<{ songId: number; time: number } | null>(
    null,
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

      emit({
        type: 'error',
        code,
        message,
        song,
      });

      onLoadError?.(song, error, attempts);
    },
    [emit, onLoadError],
  );

  const loadSong = useLoadSong(
    {
      service,
      audioEl,
      currentSong,
      playList,
      isPlayingIntent,
      pause: pauseImmediate,
      pauseImmediate,
      fadeOut: internalRefs.fadeController?.fadeOut,
      switchFadeOutDuration,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef: refs.loadTokenRef,
      loadedSongIdRef: refs.loadedSongIdRef,
      loadingSongIdRef: refs.loadingSongIdRef,
      retry: loadRetry,
      onLoadError: handleLoadError,
    },
    playerStore,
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

  const interruptedRef = useAudioInterruption({
    enabled: enableAudioInterruption,
    audioEl,
    store: playerStore,
    pause: pauseImmediate,
    play,
    setIsPlaying,
    isSwitchingSrcRef: internalRefs.isSwitchingSrcRef,
    loadingSongIdRef: refs.loadingSongIdRef,
    // 网络恢复重载期间的 pause 不算系统打断
    ignorePauseRef: pendingResumeRef,
    resumeOnInterruptionEnd,
    onInterruptionStart,
    onInterruptionEnd,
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

  // 业务 seek：触发顶层 seek 事件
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

  // MediaSession seek：走底层 seek，不改变意图，但同样算用户 seek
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
    onPrev: actions.playPrev,
    onNext: actions.playNext,
    onSeek: onMediaSessionSeek,
    onFastSeek: onMediaSessionFastSeek,
    onSeekForward,
    onSeekBackward,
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
  };

  useControllerRegister(
    audioId,
    controllerMethods,
    registerController,
    unregisterController,
  );

  useEffect(() => {
    return () => {
      getOrCreatePlayerPhysicalStore(audioId).getState().reset();
      getOrCreatePlaybackTimeStore(audioId).getState().reset();
      pendingResumeRef.current = null;
    };
  }, [audioId]);

  return {
    audioEl,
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
  };
};
