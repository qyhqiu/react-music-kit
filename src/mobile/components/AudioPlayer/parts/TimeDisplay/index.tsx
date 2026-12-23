import React from 'react';

import classNames from 'classnames';

import {
  selectCurrentSong,
  selectDuration,
  selectPlaybackTimeSeconds,
} from '../../../../../selectors';
import { formatSeconds } from '../../../../../utils/format';

import {
  usePlaybackTimeStore,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../../hooks';
import './style.less';

interface TimePartProps {
  className?: string;
}

/** 当前播放时间 */
const CurrentTime: React.FC<TimePartProps> = ({ className }) => {
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);

  return (
    <span className={classNames('time-current', className)}>
      {formatSeconds(currentTime)}
    </span>
  );
};
CurrentTime.displayName = 'Audio.TimeDisplay.CurrentTime';

/** 音频总时长 */
const Duration: React.FC<TimePartProps> = ({ className }) => {
  const duration = usePlayerPhysicalStore(selectDuration);

  const currentSong = usePlayerStore(selectCurrentSong);

  // 当前可用时长（秒）：音频真实时长优先，其次歌曲元数据时长（duration 为毫秒）
  const availableDuration = duration || (currentSong?.duration || 0) / 1000;

  return (
    <span className={classNames('time-duration', className)}>
      {formatSeconds(availableDuration)}
    </span>
  );
};
Duration.displayName = 'Audio.TimeDisplay.Duration';

interface TimeDisplayProps {
  className?: string;
  children?: React.ReactNode;
  /** 是否启用左右两端分布布局 */
  split?: boolean;
}

type TimeDisplayType = React.FC<TimeDisplayProps> & {
  CurrentTime: React.FC<TimePartProps>;
  Duration: React.FC<TimePartProps>;
};

export const TimeDisplay: TimeDisplayType = ({
  className,
  children,
  split = false,
}) => {
  return (
    <div
      className={classNames(
        'music-kit-mobile-audio-player-time time',
        { 'is-split': split },
        className,
      )}
    >
      {children ?? (
        <>
          <CurrentTime />
          <span className="time-separator">/</span>
          <Duration />
        </>
      )}
    </div>
  );
};

TimeDisplay.CurrentTime = CurrentTime;
TimeDisplay.Duration = Duration;
TimeDisplay.displayName = 'Audio.TimeDisplay';
