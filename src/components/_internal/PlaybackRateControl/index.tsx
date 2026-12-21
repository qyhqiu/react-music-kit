import classNames from 'classnames';
import React, { useMemo } from 'react';

import { Icon } from '../../Icon';

import '../../../styles/variables.less';
import './style.less';

export interface PlaybackRateOption {
  label?: string;
  value: number;
}

export const DEFAULT_PLAYBACK_RATES: PlaybackRateOption[] = [
  { label: '0.5×', value: 0.5 },
  { label: '0.75×', value: 0.75 },
  { label: '1×', value: 1 },
  { label: '1.25×', value: 1.25 },
  { label: '1.5×', value: 1.5 },
  { label: '2×', value: 2 },
];

const MIN_RATE = 0.25;
const MAX_RATE = 4;

function normalizePlaybackRates(
  options?: PlaybackRateOption[],
): PlaybackRateOption[] {
  if (!options || options.length === 0) {
    return DEFAULT_PLAYBACK_RATES;
  }

  const seen = new Set<number>();
  const normalized: PlaybackRateOption[] = [];

  for (const item of options) {
    const raw = item?.value;
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[PlaybackRateControl] 忽略非法倍速项:', item);
      }
      continue;
    }

    const value = Math.min(MAX_RATE, Math.max(MIN_RATE, raw));

    if (value !== raw && process.env.NODE_ENV !== 'production') {
      console.warn(
        `[PlaybackRateControl] 倍速 ${raw} 超出范围，已修正为 ${value}`,
      );
    }

    if (seen.has(value)) continue;
    seen.add(value);

    normalized.push({
      value,
      label: item.label || `${value}×`,
    });
  }

  if (normalized.length === 0) return DEFAULT_PLAYBACK_RATES;

  normalized.sort((a, b) => a.value - b.value);
  return normalized;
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
  const rates = useMemo(() => normalizePlaybackRates(options), [options]);

  const currentRate = useMemo(() => {
    const found = rates.find((item) => item.value === playbackRate);
    return (
      found ??
      rates.find((item) => item.value === 1) ??
      rates[0] ?? {
        label: `${playbackRate}×`,
        value: playbackRate,
      }
    );
  }, [rates, playbackRate]);

  const handleSelect = (value: number) => {
    if (disabled) return;
    if (value === playbackRate) return;
    onChange?.(value);
  };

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
