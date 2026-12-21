import { Progress, Slider } from 'antd';
import classNames from 'classnames';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import '../../../styles/variables.less';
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
  const [previewTime, setPreviewTime] = useState<number | null>(null);

  // 标记用户是否正在主动拖拽，避免拖动期间被外部 currentTime 覆盖
  const isDraggingRef = useRef(false);

  const availableDuration = duration;
  const canDrag = canSeek && availableDuration > 0;

  const showTime = previewTime ?? currentTime;
  const progress = availableDuration
    ? Math.min(100, Math.max(0, (showTime / availableDuration) * 100))
    : 0;

  // 底层 seek 完成后清理预览
  useEffect(() => {
    if (!seeking && isDraggingRef.current) {
      isDraggingRef.current = false;
      setPreviewTime(null);
    }
  }, [seeking]);

  const handleChange = useCallback(
    (value: number) => {
      if (!canDrag) return;
      isDraggingRef.current = true;
      setPreviewTime((value / 100) * availableDuration);
    },
    [canDrag, availableDuration],
  );

  const handleChangeComplete = useCallback(
    (value: number) => {
      if (!canDrag) return;

      const targetTime = (value / 100) * availableDuration;

      // 原地点击/拖到当前位置：浏览器可能不触发 seeking 事件，
      // 这里主动清理，避免 previewTime 永远不清空导致进度条卡死。
      if (Math.abs(targetTime - currentTime) < 0.01) {
        isDraggingRef.current = false;
        setPreviewTime(null);
        return;
      }

      onSeek(targetTime);
    },
    [canDrag, availableDuration, currentTime, onSeek],
  );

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
          strokeColor="rgba(0, 0, 0, 0.06)"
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
