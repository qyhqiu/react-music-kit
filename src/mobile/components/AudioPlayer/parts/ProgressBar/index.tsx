import React from 'react';

import classNames from 'classnames';

import {
  selectBufferedPercent,
  selectBuffering,
  selectDuration,
  selectIsReady,
  selectPlaybackTimeSeconds,
  selectPlaying,
  selectSeeking,
} from '../../../../../selectors';

import {
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
} from '../../../../../hooks';
import { ProgressSlider } from '../../../../../shared/_internal/mobile/ProgressSlider';
import { WavePlaying } from '../../../../../shared/components/Icons';

import './style.less';

export const ProgressBar: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => {
  const { onSeek } = usePlayerActions();

  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
  const duration = usePlayerPhysicalStore(selectDuration);
  const seeking = usePlayerPhysicalStore(selectSeeking);
  const bufferedPercent = usePlayerPhysicalStore(selectBufferedPercent);

  const isReady = usePlayerPhysicalStore(selectIsReady);
  const playing = usePlayerPhysicalStore(selectPlaying);
  const buffering = usePlayerPhysicalStore(selectBuffering);

  const canSeek = duration > 0;
  const isVisualPlaying = playing && isReady && !(buffering && !seeking);

  return (
    <ProgressSlider
      currentTime={currentTime}
      duration={duration}
      bufferedPercent={bufferedPercent}
      seeking={seeking}
      canSeek={canSeek}
      onSeek={onSeek}
      className={classNames('audio-player-progress-wrapper', className)}
      icon={<WavePlaying active={isVisualPlaying} />}
      style={style}
    />
  );
};

ProgressBar.displayName = 'AudioPlayer.ProgressBar';
