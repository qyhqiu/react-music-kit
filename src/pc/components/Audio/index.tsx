import classNames from 'classnames';
import React, { useEffect, useMemo, useState } from 'react';

import { useAudio } from '../../../hooks/useAudio';
import { AudioContext } from './context';
import type { AudioContextValue, AudioProps } from './types';
import { createAudioStore } from './utils/audioStore';

import { MuteButton } from './parts/MuteButton';
import { PlaybackRateControl } from './parts/PlaybackRateControl';
import { PlayButton } from './parts/PlayButton';
import { ProgressBar } from './parts/ProgressBar';
import { TimeDisplay } from './parts/TimeDisplay';
import { VolumeControl } from './parts/VolumeControl';
import { AudioControlsPreset } from './presets/ControlsPreset';
import { AudioIconPreset } from './presets/IconPreset';
import { AudioProgressPreset } from './presets/ProgressPreset';

import '../../../styles/variables.less';
import './index.less';
import './preset.less';

const AudioRoot: React.FC<AudioProps> = ({
  src,
  type = 'progress',
  className,
  style,
  children,
  onEnded,
  ...hookProps
}) => {
  const audioApi = useAudio({ ...hookProps, src });

  const {
    currentTime,
    buffered,
    buffering,
    seeking,
    seekable,

    internalRefs,
    src: currentSrc,

    playing,
    duration,
    isReady,
    isLive,
    isAtLiveEdge,
    canSeek,
    muted,
    volume,
    playbackRate,
    ended,
    audioEl,
    preservesPitch,

    //  抽取稳定的操作函数
    play,
    pause,
    togglePlay,
    seek,
    fastSeek,
    setAudioSrc,
    setVolume,
    setPlaybackRate,
    setPreservesPitch,
    mute,
    unmute,
    toggleMute,
    seekToLiveEdge,
    reloadSource,
    // 丢弃其他不需要放入 Context 的属性
    ...restIgnore
  } = audioApi;

  void internalRefs;
  void restIgnore;

  // 高频状态放独立 store；惰性初始化，避免每次 render 创建新 store
  const [store] = useState(() =>
    createAudioStore({ currentTime, buffered, seeking, buffering, seekable }),
  );

  useEffect(() => {
    store.setState({ currentTime, buffered, seeking, buffering, seekable });
  }, [store, currentTime, buffered, seeking, buffering, seekable]);

  const onEndedRef = React.useRef(onEnded);
  onEndedRef.current = onEnded;

  useEffect(() => {
    if (ended) {
      onEndedRef.current?.();
    }
  }, [ended]);

  const ctxValue: AudioContextValue = useMemo(
    () => ({
      // 低频状态
      playing,
      duration,
      isReady,
      isLive,
      isAtLiveEdge,
      canSeek,
      muted,
      volume,
      playbackRate,
      ended,
      audioEl,
      preservesPitch,

      // 操作
      play,
      pause,
      togglePlay,
      seek,
      fastSeek,
      setAudioSrc,
      setVolume,
      setPlaybackRate,
      setPreservesPitch,
      mute,
      unmute,
      toggleMute,
      seekToLiveEdge,
      reloadSource,

      // 配置与高频 Store
      store,
      type,
      src: currentSrc,
    }),
    [
      playing,
      duration,
      isReady,
      isLive,
      isAtLiveEdge,
      canSeek,
      muted,
      preservesPitch,
      volume,
      playbackRate,
      ended,
      audioEl,
      play,
      pause,
      togglePlay,
      seek,
      fastSeek,
      setAudioSrc,
      setVolume,
      setPlaybackRate,
      setPreservesPitch,
      mute,
      unmute,
      toggleMute,
      seekToLiveEdge,
      reloadSource,
      store,
      type,
      currentSrc,
    ],
  );

  if (type === 'none') {
    return (
      <AudioContext.Provider value={ctxValue}>
        <div
          className={classNames('audio-preset-container', className)}
          style={style}
        >
          {children}
        </div>
      </AudioContext.Provider>
    );
  }

  function renderPreset(type: AudioProps['type']) {
    switch (type) {
      case 'controls':
        return <AudioControlsPreset />;
      case 'icon':
        return <AudioIconPreset />;
      case 'progress':
      default:
        return <AudioProgressPreset />;
    }
  }

  return (
    <AudioContext.Provider value={ctxValue}>
      <div
        className={classNames('audio-preset-container', className)}
        style={style}
      >
        {renderPreset(type)}
        {children}
      </div>
    </AudioContext.Provider>
  );
};

export interface AudioComponent extends React.FC<AudioProps> {
  PlayButton: typeof PlayButton;
  ProgressBar: typeof ProgressBar;
  TimeDisplay: typeof TimeDisplay;
  VolumeControl: typeof VolumeControl;
  PlaybackRateControl: typeof PlaybackRateControl;
  MuteButton: typeof MuteButton;
}

export const Audio: AudioComponent = Object.assign(AudioRoot, {
  PlayButton,
  ProgressBar,
  TimeDisplay,
  VolumeControl,
  PlaybackRateControl,
  MuteButton,
});

// Subpath Exports
export { useAudioContext, useAudioSelector } from './context';
export type {
  AudioContextValue,
  AudioProps,
  AudioStoreState,
  AudioType,
} from './types';
