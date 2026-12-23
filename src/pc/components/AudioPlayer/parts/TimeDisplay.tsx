import React from 'react';

import classNames from 'classnames';

import {
  selectCurrentSong,
  selectDuration,
  selectPlaybackTimeSeconds,
} from '../../../../selectors';
import { formatSeconds } from '../../../../utils/format';

import {
  usePlaybackTimeStore,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';

export const TimeDisplay: React.FC<{ className?: string }> = ({
  className,
}) => {
  const duration = usePlayerPhysicalStore(selectDuration);
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
  const currentSong = usePlayerStore(selectCurrentSong);

  // 当前可用时长（秒）：音频真实时长优先，其次歌曲元数据时长（duration 为毫秒）
  const availableDuration = duration || (currentSong?.duration || 0) / 1000;

  return (
    <span className={classNames('time-display', className)}>
      {formatSeconds(currentTime)}/{formatSeconds(availableDuration)}
    </span>
  );
};

TimeDisplay.displayName = 'AudioPlayer.TimeDisplay';
