import classNames from 'classnames';
import { IconProps } from './types';

export default function Play2PauseCircle({
  active = false,
  onClick,
  style,
  className = '',
  color = 'currentColor',
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const commonTransition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`;

  // 播放三角：围绕中心缩放淡出
  const playStyle: React.CSSProperties = {
    opacity: active ? 0 : 1,
    transform: active ? 'scale(0.5)' : 'scale(1)',
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition: commonTransition,
  };

  // 暂停双竖线基础样式：未激活时向中心收拢
  const leftBarStyle: React.CSSProperties = {
    opacity: active ? 1 : 0,
    transform: active
      ? 'translateX(0px) scaleY(1)'
      : 'translateX(2.7px) scaleY(0.55)',
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition: commonTransition,
  };

  const rightBarStyle: React.CSSProperties = {
    opacity: active ? 1 : 0,
    transform: active
      ? 'translateX(0px) scaleY(1)'
      : 'translateX(-2.7px) scaleY(0.55)',
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition: commonTransition,
  };

  return (
    <span
      onClick={onClick}
      aria-label={active ? '暂停' : '播放'}
      aria-pressed={active}
      className={classNames(
        'music-kit_svg-icon icon_play-2-pause-circle',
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
        {/* 静止的外圈缺口圆环 */}
        <circle
          cx="12"
          cy="12"
          r="9.6"
          strokeDasharray="55.62 4.7"
          transform="rotate(56 12 12)"
        />

        {/* 内部播放三角 */}
        <path d="M 8.8 7.2 L 16.2 12 L 8.8 16.8 Z" style={playStyle} />

        {/* 内部暂停双竖线 */}
        <line x1="9.3" y1="7" x2="9.3" y2="17" style={leftBarStyle} />
        <line x1="14.7" y1="7" x2="14.7" y2="17" style={rightBarStyle} />
      </svg>
    </span>
  );
}
