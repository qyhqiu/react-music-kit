import React, { useMemo } from 'react';

import { useAudioPlayer } from '../../../hooks/useAudioPlayer';

import classNames from 'classnames';
import { AudioPlayerContext } from '../../../hooks/player/context';
import type { IPlayerProps } from '../../../types';
import { AlbumCover } from './parts/AlbumCover';
import { ModeButton } from './parts/ModeButton';
import { MuteButton } from './parts/MuteButton';
import { NextButton } from './parts/NextButton';
import { PlayButton } from './parts/PlayButton';
import { PlayList } from './parts/PlayList';
import { PlayListControl } from './parts/PlayListControl';
import { PrevButton } from './parts/PrevButton';

import { PlaybackRateControl } from './parts/PlaybackRateControl';
import { ProgressBar } from './parts/ProgressBar';
import { SongInfo } from './parts/SongInfo';
import { TimeDisplay } from './parts/TimeDisplay';
import { VolumeControl } from './parts/VolumeControl';

import '../../../styles/variables.less';
import './index.less';
import './preset.less';

export interface AudioPlayerProps extends IPlayerProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

const AudioPlayerRoot: React.FC<AudioPlayerProps> = ({
  className,
  style,
  children,
  audioId = '__default__',
  ...playerProps
}) => {
  useAudioPlayer({ ...playerProps, audioId });

  const ctxValue = useMemo(() => ({ audioId }), [audioId]);
  // preset
  const defaultPreset = (
    <div className="music-kit-audio-player-preset-container">
      <div className="flex-c left">
        <AlbumCover />
        <div>
          <div className="flex-c info-con">
            <SongInfo />
            <TimeDisplay />
          </div>
          <ProgressBar />
        </div>
      </div>

      <div className="flex-c middle">
        <PrevButton />
        <PlayButton />
        <NextButton />
      </div>

      <div className="flex-c right">
        <ModeButton />
        <PlayListControl />
        <PlaybackRateControl />
        <VolumeControl />
      </div>
    </div>
  );

  return (
    <AudioPlayerContext.Provider value={ctxValue}>
      <div
        className={classNames('music-kit-audio-player-root', className)}
        style={style}
      >
        {children || defaultPreset}
      </div>
    </AudioPlayerContext.Provider>
  );
};

// 挂载子组件
export interface AudioPlayerComponent extends React.FC<AudioPlayerProps> {
  AlbumCover: typeof AlbumCover;
  PlayButton: typeof PlayButton;
  PrevButton: typeof PrevButton;
  NextButton: typeof NextButton;
  ProgressBar: typeof ProgressBar;
  VolumeControl: typeof VolumeControl;
  ModeButton: typeof ModeButton;
  MuteButton: typeof MuteButton;
  PlayListControl: typeof PlayListControl;
  PlayList: typeof PlayList;
  PlaybackRateControl: typeof PlaybackRateControl;
  TimeDisplay: typeof TimeDisplay;
  SongInfo: typeof SongInfo;
}

export const AudioPlayer: AudioPlayerComponent = Object.assign(
  AudioPlayerRoot,
  {
    AlbumCover,
    PlayButton,
    PrevButton,
    NextButton,
    ProgressBar,
    VolumeControl,
    ModeButton,
    MuteButton,
    PlayListControl,
    PlayList,
    PlaybackRateControl,
    TimeDisplay,
    SongInfo,
  },
);

export type { PlayListProps, SongListItemProps } from './parts/PlayList/types';
