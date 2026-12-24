import { useEffect, useState } from 'react';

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
import type { IPlayerProps, IPlayerReturnProps } from '../../types';
import { useAudio } from '../useAudio';

import { usePlayerActions } from './actions/usePlayerActions';
import { useBatchStateSync } from './effects/useBatchStateSync';
import { useControllerRegister } from './effects/useControllerRegister';
import { useDefaultPlayList } from './effects/useDefaultPlayList';
import { useEndedHandler } from './effects/useEndedHandler';
import { useFullPhysicalSync } from './effects/useFullPhysicalSync';
import { useIntentAlign } from './effects/useIntentAlign';
import { useLoadSong } from './effects/useLoadSong';
import { useMediaSession } from './effects/useMediaSession';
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
    enableWakeLock = false,
    enableMediaSession = false,
    timeScale = 15,
    onError,
    audioId = '__default__',
  } = props;

  const playerStore = getOrCreatePlayerStore(audioId);
  const timeStore = getOrCreatePlaybackTimeStore(audioId);

  const refs = useLoadRefs();

  // audioId 变化时清空加载/节流标记，避免旧实例状态带入新实例
  useEffect(() => {
    refs.loadTokenRef.current += 1;
    refs.loadedSongIdRef.current = null;
    refs.loadingSongIdRef.current = null;
    refs.lastUserSwitchAtRef.current = 0;
    refs.lastEndedSwitchAtRef.current = 0;
  }, [audioId, refs]);

  // action 引用稳定：直接从 getState 取，不需要订阅
  const {
    setIsPlaying,
    setCurrentPlayingSongId,
    // 音量写回 player store（持久化的用户设置）
    setVolume: setStoreVolume,
    addToPlaylist,
    addSongsAndPlay,
    clearPlaylist,
    switchToPlaylistSong,
    removeFromPlaylist,
  } = playerStore.getState();

  // 物理态同步通道来自独立的非持久化 physical store
  const { batchUpdate } = getOrCreatePlayerPhysicalStore(audioId).getState();

  // 响应式状态：必须 useStore 订阅
  const playMode = useStore(playerStore, (s) => s.playMode);
  const currentSong = useStore(playerStore, selectCurrentSong);
  const playList = useStore(playerStore, selectPlayList);
  const storeVolume = useStore(playerStore, selectVolume);
  const isPlayingIntent = useStore(playerStore, (s) => s.isPlaying);

  const [initialVolume] = useState<number>(
    () => playerStore.getState().volume ?? 0.3,
  );

  useDefaultPlayList(defaultPlayList, audioId);

  const audio = useAudio({
    ...props,
    h5,
    autoPlay,
    preload,
    volume: initialVolume,
    loop: playMode === 'single',
    onError: (code, reason) => {
      // 内部处理：打印 + 暂停 + 重置播放意图
      console.error(reason ?? '播放失败，请稍后重试');
      audio.audioEl?.pause();
      setIsPlaying(false);
      // 透传给业务层（后置调用，业务回调不影响内部处理）
      onError?.(code, reason);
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
    seek,
    fastSeek,
    setAudioSrc,
    setVolume,
    setPlaybackRate,
    toggleMute,
  } = audio;

  useVolumeSync({ storeVolume, volume, setVolume, setStoreVolume });

  useResetOnEmpty({ playListLength: playList.length, setPlaybackRate });

  const setCurrentTimeBySeconds = timeStore.getState().setCurrentTimeBySeconds;
  const resetTime = timeStore.getState().reset;

  // 监听切歌（currentSong?.id 变化时），强制重置高精度时间 store
  useEffect(() => {
    resetTime();
  }, [currentSong?.id, resetTime]);

  useRafTimeSync({ audioEl, playing, setCurrentTimeBySeconds });

  useLoadSong(
    {
      service,
      audioEl,
      currentSong,
      playList,
      pause,
      setAudioSrc,
      setIsPlaying,
      loadTokenRef: refs.loadTokenRef,
      loadedSongIdRef: refs.loadedSongIdRef,
      loadingSongIdRef: refs.loadingSongIdRef,
    },
    playerStore,
  );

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
      pause,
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
    // 底层 seek，不改变意图；直播 / 无源 / DVR 由 useControls 内部处理
    onSeek: seek,
    // 可选：由 useAudio 的 fastSeek 接管
    onFastSeek: fastSeek,
    onSeekForward: actions.onSeekForward,
    onSeekBackward: actions.onSeekBackward,
  });

  useBatchStateSync({ duration, playing, isReady, batchUpdate });
  useFullPhysicalSync({ audio, batchUpdate });

  const controllerMethods = {
    playNext: actions.playNext,
    playPrev: actions.playPrev,
    onSwitchPlayMode: actions.onSwitchPlayMode,
    onSeek: actions.onSeek,
    onSeekForward: actions.onSeekForward,
    onSeekBackward: actions.onSeekBackward,
    onTogglePlay: actions.onTogglePlay,
    onPlay: actions.onPlay,
    onPause: actions.onPause,
    onVolumeChange: setVolume,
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

  // 卸载清理：复位物理 store 与时间 store，
  // 避免残留死 audioEl 引用与「假播放中」快照影响后续订阅者。
  // （音量在 player store，属持久化的用户设置，卸载不清零）
  // 注意：只复位状态、不删除缓存实例——外部组件可能仍在订阅该实例，
  // 删除缓存会让新旧引用分裂成两套状态（彻底清理请显式调用 removePlayer*Store）
  useEffect(() => {
    return () => {
      getOrCreatePlayerPhysicalStore(audioId).getState().reset();
      getOrCreatePlaybackTimeStore(audioId).getState().reset();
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
    onVolumeChange: setVolume,
    onRateChange: setPlaybackRate,
    onToggleMute: toggleMute,
    addToPlaylist,
    addSongsAndPlay,
    clearPlaylist,
    switchToPlaylistSong,
    removeFromPlaylist,
  };
};
