import React from 'react';

import classNames from 'classnames';
import { IconProps } from './types';

export default function Play2PauseOutlined({
  active = false,
  onClick,
  className = '',
  color = 'currentColor',
  style,
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';

  // 播放三角：active 时缩小淡出；非 active 时放大淡入
  const playStyle: React.CSSProperties = {
    opacity: active ? 0 : 1,
    transform: active
      ? 'scale(0.55) translateX(1.5px)'
      : 'scale(1) translateX(0px)',
    transformOrigin: 'center center',
    transformBox: 'fill-box',
    transition: `opacity ${duration} ${easing}, transform ${duration} ${easing}`,
  };

  // 暂停双竖线共用过渡
  const barBaseStyle: React.CSSProperties = {
    opacity: active ? 1 : 0,
    transformBox: 'fill-box',
    transformOrigin: 'center center',
    transition: `opacity ${duration} ${easing}, transform ${duration} ${easing}`,
  };

  return (
    <span
      onClick={onClick}
      aria-label={active ? '暂停' : '播放'}
      aria-pressed={active}
      className={classNames(
        'music-kit_svg-icon icon_play-2-pause-outlined',
        className,
      )}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 播放三角 */}
        <path
          d="M 2.8 5.2 C 2.8 3.5 4.5 2.4 6.2 3.3 L 19.2 10.4 C 21.0 11.4 21.0 12.6 19.2 13.6 L 6.2 20.7 C 4.5 21.6 2.8 20.5 2.8 18.8 Z"
          style={playStyle}
        />

        {/* 暂停左竖条：未激活时向中心收拢 3.6px */}
        <rect
          x="6.5"
          y="2.8"
          width="3.8"
          height="18.4"
          rx="1.9"
          style={{
            ...barBaseStyle,
            transform: active
              ? 'translateX(0px) scale(1)'
              : 'translateX(3.6px) scale(0.65)',
          }}
        />

        {/* 暂停右竖条：未激活时向中心收拢 -3.6px */}
        <rect
          x="13.7"
          y="2.8"
          width="3.8"
          height="18.4"
          rx="1.9"
          style={{
            ...barBaseStyle,
            transform: active
              ? 'translateX(0px) scale(1)'
              : 'translateX(-3.6px) scale(0.65)',
          }}
        />
      </svg>
    </span>
  );
}
