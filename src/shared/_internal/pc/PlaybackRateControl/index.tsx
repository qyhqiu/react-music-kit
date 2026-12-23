import classNames from 'classnames';
import React from 'react';

import { Icon } from '../../../components/Icons';

import { usePlaybackRateControl } from '../../hooks/usePlaybackRateControl';

import '../../../../styles/variables.less';
import './style.less';

export interface PlaybackRateOption {
  label?: string;
  value: number;
}

export interface PlaybackRateControlProps {
  /** 当前倍速 */
  playbackRate: number;
  /** 选择倍速回调 */
  onChange?: (rate: number) => void;
  /** 可选：自定义倍速列表，默认 DEFAULT_PLAYBACK_RATES */
  options?: PlaybackRateOption[];
  /** 是否禁用 */
  disabled?: boolean;
  /** 禁用时的提示文案，优先级高于 title */
  disabledTip?: string;
  /** 正常状态的提示文案 */
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const PlaybackRateControl: React.FC<PlaybackRateControlProps> = ({
  playbackRate,
  onChange,
  options,
  disabled = false,
  disabledTip,
  title = '播放速度',
  className,
  style,
}) => {
  const { rates, currentRate, handleSelect } = usePlaybackRateControl({
    playbackRate,
    options,
    disabled,
    onChange,
  });

  return (
    <div
      className={classNames(
        'music-kit-playback-rate-control',
        {
          disabled,
        },
        className,
      )}
      style={style}
      title={disabled ? (disabledTip ?? title) : title}
    >
      <span className="txt">{currentRate.label}</span>

      <Icon type="arrow-down" className="bar-icon-arrow" />

      <div className="playback-rate-out">
        <ul className="items">
          {rates.map((item) => (
            <li
              key={item.value}
              className={classNames({
                active: item.value === playbackRate,
              })}
              onClick={() => handleSelect(item.value)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

PlaybackRateControl.displayName = 'PlaybackRateControl';
