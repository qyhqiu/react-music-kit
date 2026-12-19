import classNames from 'classnames';
import React, { useMemo } from 'react';
import { Icon } from '../../Icon';
import { useAudioContext } from '../context';

const PLAYBACK_RATES = [
  { label: '0.5×', value: 0.5 },
  { label: '0.75×', value: 0.75 },
  { label: '1×', value: 1 },
  { label: '1.25×', value: 1.25 },
  { label: '1.5×', value: 1.5 },
  { label: '2×', value: 2 },
];

export const RateControl: React.FC<{ className?: string }> = ({
  className,
}) => {
  const { playbackRate, setPlaybackRate, isLive } = useAudioContext();

  const currentRate = useMemo(
    () =>
      PLAYBACK_RATES.find((r) => r.value === playbackRate) ?? PLAYBACK_RATES[2],
    [playbackRate],
  );

  return (
    <div
      className={classNames(
        'audio-rate_control rate_control',
        {
          disabled: isLive,
        },
        className,
      )}
      // 如果是直播，title 提示
      title={isLive ? '直播不支持倍速' : '播放速度'}
    >
      <span className="txt">{currentRate.label}</span>

      <Icon type="arrow-down" className="bar_icon_arrow_" />
      <div className="rate_out">
        <ul className="items">
          {PLAYBACK_RATES.map((item) => (
            <li
              key={item.value}
              className={classNames({
                active: item.value === playbackRate,
              })}
              onClick={() => !isLive && setPlaybackRate(item.value)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
RateControl.displayName = 'Audio.RateControl';
