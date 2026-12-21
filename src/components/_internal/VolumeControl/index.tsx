import { Popover, Slider } from 'antd';
import classNames from 'classnames';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import '../../../styles/variables.less';
import './style.less';

export interface VolumeControlProps {
  /** 当前音量 0 ~ 1 */
  volume: number;
  /** 是否静音 */
  muted: boolean;
  /** 音量变化回调（松手后触发） */
  onChange: (value: number) => void;
  /** 排列方向，默认水平 */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  style?: React.CSSProperties;
  /** 静音按钮节点，由适配层绑定各自的 MuteButton */
  muteButton?: React.ReactNode;
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  volume,
  muted,
  onChange,
  orientation = 'horizontal',
  className,
  style,
  muteButton,
}) => {
  const [innerVolume, setInnerVolume] = useState(volume);
  // 拖拽期间不被外部 volume 覆盖，防止滑块乱跳
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!isDraggingRef.current) {
      setInnerVolume(muted ? 0 : volume);
    }
  }, [volume, muted]);

  const handleChange = useCallback((value: number) => {
    isDraggingRef.current = true;
    setInnerVolume(value);
  }, []);

  const handleAfterChange = useCallback(
    (value: number) => {
      isDraggingRef.current = false;
      onChange?.(value);
    },
    [onChange],
  );

  const sliderNode = (
    <Slider
      className="music-kit-volume-slider"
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

  if (orientation === 'horizontal') {
    return (
      <div
        className={classNames('music-kit-volume-control-wrapper', className)}
        style={style}
      >
        {muteButton}
        {sliderNode}
      </div>
    );
  }

  return (
    <div
      className={classNames('music-kit-volume-control-wrapper', className)}
      style={style}
    >
      <Popover
        content={
          <div className="music-kit-vertical-volume-wrapper">{sliderNode}</div>
        }
        placement="top"
        trigger="hover"
        arrow={false}
        align={{ offset: [0, -8] }}
        classNames={{ root: 'music-kit-volume-popover' }}
      >
        <div className="music-kit-mute-btn-trigger">{muteButton}</div>
      </Popover>
    </div>
  );
};

VolumeControl.displayName = 'VolumeControl';
