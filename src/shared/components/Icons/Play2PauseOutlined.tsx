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
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    opacity: active ? 0 : 1,
    transform: active ? 'scale(0.55)' : 'scale(1)',
    transition: `opacity ${duration} ${easing}, transform ${duration} ${easing}`,
  };

  // 暂停双竖线共用过渡
  const barBaseStyle: React.CSSProperties = {
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    opacity: active ? 1 : 0,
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
        {/* 播放三角：光学居中（几何中心约 12.4，不贴边） */}
        <path
          d="M 5.0 5.6 C 5.0 3.7, 6.2 2.8, 8.0 3.5 L 18.2 10.0 C 20.4 11.0, 20.4 13.0, 18.2 14.0 L 8.0 20.5 C 6.2 21.2, 5.0 20.3, 5.0 18.4 Z"
          style={playStyle}
        />

        {/* 暂停左竖条 */}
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

        {/* 暂停右竖条 */}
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
