import React, { useMemo } from 'react';

import { SafeArea } from 'antd-mobile';
import { useAudioPlayer } from '../../../hooks/useAudioPlayer';

import classNames from 'classnames';
import { AudioPlayerContext } from '../../../hooks/player/context';
import type { IPlayerProps } from '../../../types';

import { ModeButton } from './parts/ModeButton';

import { NextButton } from './parts/NextButton';
import { PlayButton } from './parts/PlayButton';
import { PlayList } from './parts/PlayList';
import { PlayListControl } from './parts/PlayListControl';
import { PrevButton } from './parts/PrevButton';

import { ProgressBar } from './parts/ProgressBar';
import { TimeDisplay } from './parts/TimeDisplay';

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
    <div className="music-kit-mobile-audio-player-preset-container">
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

  return (
    <AudioPlayerContext.Provider value={ctxValue}>
      <div
        className={classNames('music-kit-mobile-audio-player-root', className)}
        style={style}
      >
        {children || defaultPreset}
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
  },
);

export type { PlayListProps, SongListItemProps } from './parts/PlayList/types';
