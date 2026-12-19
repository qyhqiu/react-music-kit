import { Progress, Slider } from 'antd';
import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAudioContext, useAudioSelector } from '../../context';
import LiveIcon from '../LiveIcon';

import './style.less';

export const ProgressBar: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => {
  // 1. 低频状态从 Context 拿
  const { duration, isLive, seek, canSeek } = useAudioContext();

  // 2. 高频状态直接从 Store 订阅
  const currentTime = useAudioSelector((s) => s.currentTime);
  const seeking = useAudioSelector((s) => s.seeking);
  const buffered = useAudioSelector((s) => s.buffered);

  const [previewTime, setPreviewTime] = useState<number | null>(null);

  // 3. 自动计算缓冲百分比
  const bufferedPercent = useMemo(() => {
    if (duration <= 0 || buffered.length === 0) return 0;
    const end = buffered[buffered.length - 1].end;
    return Math.min(100, (end / duration) * 100);
  }, [buffered, duration]);

  // 4. 监听 seeking 结束
  // 当底层触发 seeked 事件导致 seeking 变为 false 时，自动清空预览
  useEffect(() => {
    if (!seeking) {
      setPreviewTime(null);
    }
  }, [seeking]);

  const availableDuration = duration;
  const showTime = previewTime ?? currentTime;
  const progress = availableDuration
    ? Math.min(100, Math.max(0, (showTime / availableDuration) * 100))
    : 0;

  // 5. 拖拽交互
  const handleChange = useCallback(
    (value: number) => {
      if (!canSeek) return;
      setPreviewTime((value / 100) * availableDuration);
    },
    [canSeek, availableDuration],
  );

  const handleChangeComplete = useCallback(
    (value: number) => {
      if (!canSeek) return;
      const targetTime = (value / 100) * availableDuration;

      if (Math.abs(targetTime - currentTime) < 0.01) {
        setPreviewTime(null);
        return;
      }
      seek(targetTime);
    },
    [canSeek, availableDuration, seek, currentTime],
  );

  if (isLive) return <LiveIcon className="is_live" />;

  return (
    <div
      className={classNames('audio-progress-wrapper', className)}
      style={style}
    >
      {/* 底层：Antd Progress 作为缓冲条 */}
      <div className="audio-buffer-progress-wrapper">
        <Progress
          percent={bufferedPercent}
          showInfo={false}
          size={['100%', 3]}
          strokeColor="rgba(0, 0, 0, 0.06)"
          railColor="rgba(0, 0, 0, 0.04)"
          className="audio-buffer-progress"
        />
      </div>

      {/* 顶层：Slider 负责交互 */}
      <Slider
        className="audio-progress-slider progress_slider"
        value={progress}
        tooltip={{ open: false }}
        onChange={handleChange}
        onChangeComplete={handleChangeComplete}
      />
    </div>
  );
};

ProgressBar.displayName = 'Audio.ProgressBar';
