import React from 'react';

import classNames from 'classnames';

import {
  selectBufferedPercent,
  selectDuration,
  selectPlaybackTimeSeconds,
  selectSeeking,
} from '../../../../../selectors';

import {
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
} from '../../../../../hooks';

import { ProgressSlider } from '../../../../../shared/_internal/pc/ProgressSlider';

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

  const canSeek = duration > 0;

  return (
    <ProgressSlider
      currentTime={currentTime}
      duration={duration}
      bufferedPercent={bufferedPercent}
      seeking={seeking}
      canSeek={canSeek}
      onSeek={onSeek}
      className={classNames('audio-player-progress-wrapper', className)}
      style={style}
    />
  );
};

ProgressBar.displayName = 'AudioPlayer.ProgressBar';
