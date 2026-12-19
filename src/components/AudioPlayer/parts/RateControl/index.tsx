import React, { useMemo } from 'react';

import classNames from 'classnames';
import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';
import { selectPlaybackRate, selectPlayList } from '../../../../selectors';
import { Icon } from '../../../Icon';

import './style.less';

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
  const { onRateChange } = usePlayerActions();
  const playbackRate = usePlayerPhysicalStore(selectPlaybackRate);
  const playList = usePlayerStore(selectPlayList);

  const hasSongs = playList.length > 0;

  const currentRate = useMemo(
    () =>
      PLAYBACK_RATES.find((r) => r.value === playbackRate) ?? PLAYBACK_RATES[2],
    [playbackRate],
  );

  return (
    <div
      className={classNames('audio-playback_rate_control', className, {
        no_list: !hasSongs,
        disabled: !hasSongs,
      })}
    >
      <span className="txt" title="速度">
        {currentRate.label}
      </span>

      <Icon type="arrow-down" className="bar_icon_arrow_" />
      <div className={classNames('playback_rate_out')}>
        <ul className="items">
          {PLAYBACK_RATES.map((item) => (
            <li
              key={item.value}
              className={classNames({
                active: item.value === playbackRate,
              })}
              onClick={() => onRateChange?.(item.value)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

RateControl.displayName = 'AudioPlayer.RateControl';
