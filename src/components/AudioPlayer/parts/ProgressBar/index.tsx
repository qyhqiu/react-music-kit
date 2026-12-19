import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Progress, Slider } from 'antd';
import classNames from 'classnames';

import {
  selectBufferedPercent,
  selectDuration,
  selectPlaybackTimeSeconds,
  selectSeeking,
} from '../../../../selectors';

import {
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
} from '../../../../hooks';

import './style.less';

export const ProgressBar: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => {
  const { onSeek } = usePlayerActions();
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
  const duration = usePlayerPhysicalStore(selectDuration);
  const seeking = usePlayerPhysicalStore(selectSeeking);
  const bufferedPercent = usePlayerPhysicalStore(selectBufferedPercent);

  const [previewTime, setPreviewTime] = useState<number | null>(null);
  // ⚠️ 注意：绝对不能删除！此 ref 用于标记“用户是否正在主动拖拽进度条”。
  // 为什么不用 useState：避免拖拽时高频触发 onChange 导致整个组件重渲染，用 ref 性能最优。
  // 核心逻辑闭环：只有用户拖拽过（ref 为 true），且底层的物理 seeked 事件结束（seeking 变回 false）时，
  // 我们才去清空 previewTime。
  // 如果误删：在“点击进度条但未改变时间”等边缘场景下，会导致 previewTime 无法被清空，进度条永远卡在 previewTime，发生 UI 假死或来回闪动！
  const isDraggingRef = useRef(false);

  const availableDuration = duration;
  const canSeek = availableDuration > 0;

  const showTime = previewTime ?? currentTime;
  const progress = availableDuration
    ? Math.min(100, Math.max(0, (showTime / availableDuration) * 100))
    : 0;

  // ✅ 监听物理层的 seeking，完成后自动释放
  useEffect(() => {
    if (!seeking && isDraggingRef.current) {
      isDraggingRef.current = false;
      setPreviewTime(null); // 清理预览，恢复跟随 currentTime
    }
  }, [seeking]);

  const handleChange = useCallback(
    (value: number) => {
      if (!canSeek) return;
      isDraggingRef.current = true;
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
      onSeek(targetTime);
    },
    [canSeek, availableDuration, onSeek, currentTime],
  );

  return (
    <div
      className={classNames('audio-player-progress-wrapper', className)}
      style={style}
    >
      {/* 底层：Antd Progress 作为缓冲条 */}
      <div className="buffer-progress-wrapper">
        <Progress
          percent={bufferedPercent}
          showInfo={false}
          size={['100%', 3]}
          strokeColor="rgba(0, 0, 0, 0.06)"
          railColor="rgba(0, 0, 0, 0.04)"
          className="buffer_progress"
        />
      </div>
      {/* 顶层：Slider 负责交互 */}
      <Slider
        className="progress_slider"
        value={progress}
        tooltip={{ open: false }}
        onChange={handleChange}
        onChangeComplete={handleChangeComplete}
      />
    </div>
  );
};

ProgressBar.displayName = 'AudioPlayer.ProgressBar';
