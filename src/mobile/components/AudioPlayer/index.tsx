import React, { useMemo } from 'react';

import { SafeArea } from 'antd-mobile';
import { useAudioPlayer } from '../../../hooks/useAudioPlayer';

import classNames from 'classnames';
import { AudioPlayerContext } from '../../../hooks/player/context';
import type { IPlayerProps } from '../../../types';

import { AlbumCover } from './parts/AlbumCover';
import { ModeButton } from './parts/ModeButton';
import { NextButton } from './parts/NextButton';
import { PlayButton } from './parts/PlayButton';
import { PlayList } from './parts/PlayList';
import { PlayListControl } from './parts/PlayListControl';
import { PrevButton } from './parts/PrevButton';
import { ProgressBar } from './parts/ProgressBar';
import { SongInfo } from './parts/SongInfo';
import { TimeDisplay } from './parts/TimeDisplay';

import Mini from './presets/Mini';

import '../../../styles/variables.less';
import './index.less';
import './preset.less';

export type AudioPlayerType = 'mini' | 'default' | 'none';
export interface AudioPlayerProps extends IPlayerProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  /** 展示形式，默认 "default" */
  type?: AudioPlayerType;
}

const AudioPlayerRoot: React.FC<AudioPlayerProps> = ({
  className,
  style,
  children,
  type = 'default',
  audioId = '__default__',
  ...playerProps
}) => {
  useAudioPlayer({ ...playerProps, audioId });

  const ctxValue = useMemo(() => ({ audioId }), [audioId]);
  // preset
  const defaultPreset = (
    <div className="music-kit-mobile-audio-player-preset-container m-default-preset-container">
      <div className="flex-c top">
        <ProgressBar />
        <TimeDisplay split>
          <TimeDisplay.CurrentTime />
          <TimeDisplay.Duration />
        </TimeDisplay>
      </div>

      <div className="control">
        <ModeButton />
        <div className="flex-c middle">
          <PrevButton />
          <PlayButton />
          <NextButton />
        </div>
        <PlayListControl />
      </div>

      <SafeArea position="bottom" />
    </div>
  );

  if (type === 'none') {
    return (
      <AudioPlayerContext.Provider value={ctxValue}>
        <div
          className={classNames(
            'music-kit-mobile-audio-player-root',
            className,
          )}
          style={style}
        >
          {children}
        </div>
      </AudioPlayerContext.Provider>
    );
  }

  function renderPreset(type: AudioPlayerProps['type']) {
    switch (type) {
      case 'mini':
        return <Mini />;
      case 'default':
      default:
        return defaultPreset;
    }
  }

  return (
    <AudioPlayerContext.Provider value={ctxValue}>
      <div
        className={classNames('music-kit-mobile-audio-player-root', className)}
        style={style}
      >
        {children || renderPreset(type)}
      </div>
    </AudioPlayerContext.Provider>
  );
};

// 挂载子组件
export interface AudioPlayerComponent extends React.FC<AudioPlayerProps> {
  PlayButton: typeof PlayButton;
  PrevButton: typeof PrevButton;
  NextButton: typeof NextButton;
  ProgressBar: typeof ProgressBar;
  AlbumCover: typeof AlbumCover;
  SongInfo: typeof SongInfo;

  ModeButton: typeof ModeButton;

  PlayListControl: typeof PlayListControl;
  PlayList: typeof PlayList;

  TimeDisplay: typeof TimeDisplay;
}

export const AudioPlayer: AudioPlayerComponent = Object.assign(
  AudioPlayerRoot,
  {
    PlayButton,
    PrevButton,
    NextButton,
    ProgressBar,
    ModeButton,
    PlayListControl,
    PlayList,
    TimeDisplay,
    AlbumCover,
    SongInfo,
  },
);

export type { PlayListProps, SongListItemProps } from './parts/PlayList/types';
