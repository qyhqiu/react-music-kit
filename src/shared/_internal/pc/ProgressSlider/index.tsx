import { Progress, Slider } from 'antd';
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
      className={classNames('music-kit-progress-slider-wrapper', className)}
      style={style}
    >
      {/* 底层：缓冲条 */}
      <div className="progress-slider-buffer-wrapper">
        <Progress
          percent={bufferedPercent}
          showInfo={false}
          size={['100%', 3]}
          strokeColor="var(---musit-kit-slider-buffer)"
          railColor="rgba(0, 0, 0, 0.04)"
          className={classNames('progress-slider-buffer')}
        />
      </div>

      {/* 顶层：Slider 交互 */}
      <Slider
        className={classNames('progress-slider-control')}
        value={progress}
        tooltip={{ open: false }}
        onChange={handleChange}
        onChangeComplete={handleChangeComplete}
      />
    </div>
  );
};

ProgressSlider.displayName = 'ProgressSlider';
