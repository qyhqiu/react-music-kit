import { ProgressBar, Slider } from 'antd-mobile';
import classNames from 'classnames';
import React from 'react';
import { useProgressSlider } from '../../hooks/useProgressSlider';

import '../../../../styles/variables.less';
import './style.less';

export interface ProgressSliderProps {
  /** 当前播放时间（秒） */
  currentTime: number;
  /** 总时长（秒） */
  duration: number;
  /** 缓冲百分比 0-100 */
  bufferedPercent: number;
  /** 底层是否处于 seeking */
  seeking: boolean;
  /** 是否允许拖动 */
  canSeek: boolean;
  /** 拖动完成后的 seek 回调，入参为秒 */
  onSeek: (seconds: number) => void;

  className?: string;
  style?: React.CSSProperties;
  /** 滑块的图标 */
  icon?: React.ReactNode;
}

export const ProgressSlider: React.FC<ProgressSliderProps> = ({
  currentTime,
  duration,
  bufferedPercent,
  seeking,
  canSeek,
  onSeek,
  className,
  style,
  icon,
}) => {
  const { progress, handleChange, handleChangeComplete } = useProgressSlider({
    currentTime,
    duration,
    seeking,
    canSeek,
    onSeek,
  });

  return (
    <div
      className={classNames(
        'music-kit-mobile-progress-slider-wrapper',
        className,
      )}
      style={style}
    >
      {/* 底层：缓冲条 */}
      <div className="progress-slider-buffer-wrapper">
        <ProgressBar
          percent={bufferedPercent}
          className={classNames('progress-slider-buffer')}
          style={{
            '--fill-color': 'var(---musit-kit-slider-buffer)',
            '--track-width': '4px',
          }}
        />
      </div>

      {/* 顶层：Slider 交互 */}
      <Slider
        className={classNames('progress-slider-control')}
        value={progress}
        style={{ '--fill-color': 'var(--music-kit-slider-track, #c71721)' }}
        onChange={handleChange}
        onAfterChange={handleChangeComplete}
        icon={icon}
      />
    </div>
  );
};

ProgressSlider.displayName = 'ProgressSlider';
