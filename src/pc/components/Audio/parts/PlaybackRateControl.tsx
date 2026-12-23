import React from 'react';

import classNames from 'classnames';

import {
  PlaybackRateControl as BasePlaybackRateControl,
  type PlaybackRateOption,
} from '../../../../shared/_internal/pc/PlaybackRateControl';
import { useAudioContext } from '../context';

export const PlaybackRateControl: React.FC<{
  className?: string;
  options?: PlaybackRateOption[];
}> = ({ className, options }) => {
  const { playbackRate, setPlaybackRate, isLive } = useAudioContext();

  return (
    <BasePlaybackRateControl
      playbackRate={playbackRate}
      onChange={setPlaybackRate}
      options={options}
      disabled={isLive}
      disabledTip="直播不支持倍速"
      title="播放速度"
      className={classNames('music-kit-audio-rate-control', className)}
    />
  );
};

PlaybackRateControl.displayName = 'Audio.PlaybackRateControl';
