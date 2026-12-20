import React, { useMemo } from 'react';

import classNames from 'classnames';
import { ProgressSlider } from '../../../_internal/ProgressSlider';
import { useAudioContext, useAudioSelector } from '../../context';
import LiveIcon from '../LiveIcon';

import './style.less';

export const ProgressBar: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => {
  const { duration, isLive, seek, canSeek } = useAudioContext();

  const currentTime = useAudioSelector((s) => s.currentTime);
  const seeking = useAudioSelector((s) => s.seeking);
  const buffered = useAudioSelector((s) => s.buffered);

  const bufferedPercent = useMemo(() => {
    if (duration <= 0 || buffered.length === 0) return 0;
    const end = buffered[buffered.length - 1].end;
    return Math.min(100, (end / duration) * 100);
  }, [buffered, duration]);

  if (isLive) return <LiveIcon className="is_live" />;

  return (
    <ProgressSlider
      currentTime={currentTime}
      duration={duration}
      bufferedPercent={bufferedPercent}
      seeking={seeking}
      canSeek={canSeek}
      onSeek={seek}
      className={classNames('audio-progress-wrapper', className)}
      style={style}
    />
  );
};

ProgressBar.displayName = 'Audio.ProgressBar';
