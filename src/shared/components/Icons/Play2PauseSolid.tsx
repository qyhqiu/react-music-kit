import React from 'react';

import classNames from 'classnames';
import { IconProps } from './types';

export default function Play2PauseSolid({
  active = false,
  onClick,
  className = '',
  color = 'currentColor',
  style,
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const transition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`;

  const playStyle: React.CSSProperties = {
    opacity: active ? 0 : 1,
    transform: active ? 'scale(0.55)' : 'scale(1)',
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition,
  };

  const barBase: React.CSSProperties = {
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition,
  };

  return (
    <span
      onClick={onClick}
      aria-label={active ? '暂停' : '播放'}
      aria-pressed={active}
      className={classNames(
        'music-kit_svg-icon icon_play-2-pause-solid',
        className,
      )}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill={color}
      >
        {/* 实心播放三角 */}
        <path
          d="M 3.4 4.8 C 3.4 3.1 5.0 2.2 6.7 3.1 L 19.5 10.4 C 21.2 11.4 21.2 12.6 19.5 13.6 L 6.7 20.9 C 5.0 21.8 3.4 20.9 3.4 19.2 Z"
          style={playStyle}
        />

        {/* 暂停左竖条 */}
        <rect
          x="6.4"
          y="2.7"
          width="3.8"
          height="18.6"
          rx="1.9"
          style={{
            ...barBase,
            opacity: active ? 1 : 0,
            transform: active
              ? 'translateX(0px) scale(1)'
              : 'translateX(3.6px) scale(0.65)',
          }}
        />

        {/* 暂停右竖条 */}
        <rect
          x="13.8"
          y="2.7"
          width="3.8"
          height="18.6"
          rx="1.9"
          style={{
            ...barBase,
            opacity: active ? 1 : 0,
            transform: active
              ? 'translateX(0px) scale(1)'
              : 'translateX(-3.6px) scale(0.65)',
          }}
        />
      </svg>
    </span>
  );
}
