import classNames from 'classnames';
import React from 'react';
import { formatSeconds } from '../../../../../utils/format';
import { useAudioContext, useAudioSelector } from '../../context';
import LiveIcon from '../LiveIcon';

import './style.less';

interface TimePartProps {
  className?: string;
}

/** 当前播放时间 */
const CurrentTime: React.FC<TimePartProps> = ({ className }) => {
  const { isLive } = useAudioContext();
  const currentTime = useAudioSelector((s) => s.currentTime);

  if (isLive) return null;

  return (
    <span className={classNames('time-current', className)}>
      {formatSeconds(currentTime)}
    </span>
  );
};
CurrentTime.displayName = 'Audio.TimeDisplay.CurrentTime';

/** 音频总时长 */
const Duration: React.FC<TimePartProps> = ({ className }) => {
  const { isLive, duration } = useAudioContext();

  if (isLive) return null;

  return (
    <span className={classNames('time-duration', className)}>
      {formatSeconds(duration)}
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
  const { isLive } = useAudioContext();

  if (isLive) return <LiveIcon className="isLive" />;

  return (
    <span
      className={classNames(
        'music-kit-mobile-audio-time time',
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
    </span>
  );
};

TimeDisplay.CurrentTime = CurrentTime;
TimeDisplay.Duration = Duration;
TimeDisplay.displayName = 'Audio.TimeDisplay';
