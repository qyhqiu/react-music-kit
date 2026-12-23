import React from 'react';

import classNames from 'classnames';

import { formatSeconds } from '../../../../utils/format';
import { useAudioContext, useAudioSelector } from '../context';
import LiveIcon from './LiveIcon';

export const TimeDisplay: React.FC<{ className?: string }> = ({
  className,
}) => {
  const { isLive, duration } = useAudioContext();

  const currentTime = useAudioSelector((s) => s.currentTime);

  if (isLive) return <LiveIcon className="isLive" />;

  return (
    <span className={classNames('music-kit-audio-time time', className)}>
      {formatSeconds(currentTime)}/{formatSeconds(duration)}
    </span>
  );
};
TimeDisplay.displayName = 'Audio.TimeDisplay';
