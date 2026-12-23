import React, { useMemo } from 'react';

import classNames from 'classnames';
import { ProgressSlider } from '../../../../../shared/_internal/mobile/ProgressSlider';
import { WavePlaying } from '../../../../../shared/components/Icons';
import { useAudioContext, useAudioSelector } from '../../context';
import LiveIcon from '../LiveIcon';
import './style.less';

export const ProgressBar: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => {
  const { duration, isLive, seek, canSeek, isReady, playing } =
    useAudioContext();

  const currentTime = useAudioSelector((s) => s.currentTime);
  const seeking = useAudioSelector((s) => s.seeking);
  const buffered = useAudioSelector((s) => s.buffered);
  const buffering = useAudioSelector((s) => s.buffering);

  const bufferedPercent = useMemo(() => {
    if (duration <= 0 || buffered.length === 0) return 0;
    const end = buffered[buffered.length - 1].end;
    return Math.min(100, (end / duration) * 100);
  }, [buffered, duration]);

  const isVisualPlaying = playing && isReady && !(buffering && !seeking);

  if (isLive) return <LiveIcon />;

  return (
    <ProgressSlider
      currentTime={currentTime}
      duration={duration}
      bufferedPercent={bufferedPercent}
      seeking={seeking}
      canSeek={canSeek}
      onSeek={seek}
      className={classNames(
        'music-kit-mobile-audio-progress-wrapper',
        className,
      )}
      icon={<WavePlaying active={isVisualPlaying} />}
      style={style}
    />
  );
};

ProgressBar.displayName = 'Audio.ProgressBar';
