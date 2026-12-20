import React from 'react';

import classNames from 'classnames';
import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../hooks';
import { selectPlaybackRate, selectPlayList } from '../../../selectors';
import {
  PlaybackRateControl as BasePlaybackRateControl,
  type PlaybackRateOption,
} from '../../_internal/PlaybackRateControl';

export const PlaybackRateControl: React.FC<{
  className?: string;
  options?: PlaybackRateOption[];
}> = ({ className, options }) => {
  const { onRateChange } = usePlayerActions();
  const playbackRate = usePlayerPhysicalStore(selectPlaybackRate);
  const playList = usePlayerStore(selectPlayList);

  const hasSongs = playList.length > 0;

  return (
    <BasePlaybackRateControl
      playbackRate={playbackRate}
      onChange={onRateChange}
      options={options}
      disabled={!hasSongs}
      disabledTip="播放列表为空，暂不支持倍速"
      title="速度"
      className={classNames('audio-playback_rate_control', className, {
        no_list: !hasSongs,
      })}
    />
  );
};

PlaybackRateControl.displayName = 'AudioPlayer.PlaybackRateControl';
