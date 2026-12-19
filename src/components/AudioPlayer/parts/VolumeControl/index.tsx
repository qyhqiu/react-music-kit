import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Popover, Slider } from 'antd';
import classNames from 'classnames';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';
import { selectMuted, selectVolume } from '../../../../selectors';
import { MuteButton } from '../MuteButton';

import './style.less';

export interface VolumeControlProps {
  className?: string;
  /** 排列方向，默认水平 */
  orientation?: 'horizontal' | 'vertical';
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  className,
  orientation = 'horizontal',
}) => {
  const muted = usePlayerPhysicalStore(selectMuted);
  const volume = usePlayerStore(selectVolume);
  const { onVolumeChange } = usePlayerActions();

  const [innerVolume, setInnerVolume] = useState(volume);
  // ✅ 拖拽期间不被外部 volume 覆盖，防止滑块乱跳
  const isDraggingRef = useRef(false);

  useEffect(() => {
    setInnerVolume(muted ? 0 : volume);
  }, [setInnerVolume, volume, muted]);

  useEffect(() => {
    // 只有在非拖拽状态下，才同步外部 volume
    if (!isDraggingRef.current) {
      setInnerVolume(volume);
    }
  }, [volume]);

  const handleChange = useCallback((value: number) => {
    isDraggingRef.current = true;
    setInnerVolume(value);
  }, []);

  const handleAfterChange = useCallback(
    (value: number) => {
      isDraggingRef.current = false;
      onVolumeChange?.(value);
    },
    [onVolumeChange],
  );

  // ✅ 将 Slider 抽离成公共变量，根据 orientation 动态增加 vertical 属性
  const sliderNode = (
    <Slider
      className={classNames('volume_slider')}
      orientation={orientation}
      value={innerVolume}
      tooltip={{ open: false }}
      step={0.01}
      min={0}
      max={1}
      onChange={handleChange}
      onChangeComplete={handleAfterChange}
    />
  );

  // ✅ 如果是水平方向，保持原有布局
  if (orientation === 'horizontal') {
    return (
      <div className={classNames('audio-volume_control_wrap', className)}>
        <MuteButton />
        {sliderNode}
      </div>
    );
  }

  // ✅ 如果是垂直方向，使用 Popover 弹出
  return (
    <div className={classNames('audio-volume_control_wrap', className)}>
      <Popover
        content={<div className="vertical-volume-wrapper">{sliderNode}</div>}
        placement="top"
        trigger="hover"
        arrow={false}
        align={{ offset: [0, -8] }}
        classNames={{ root: 'audio-volume-popover' }}
      >
        <div className="mute-btn-trigger">
          <MuteButton />
        </div>
      </Popover>
    </div>
  );
};

VolumeControl.displayName = 'AudioPlayer.VolumeControl';
