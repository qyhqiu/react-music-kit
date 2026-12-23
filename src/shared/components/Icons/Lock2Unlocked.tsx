import classNames from 'classnames';
import { IconProps } from './types';

export default function Lock2Unlocked({
  active = false, // false: 锁定, true: 解锁
  onClick,
  color = 'currentColor',
  className = '',
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const commonTransition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`;

  // 锁梁变换：围绕锁体顶部中心收拢/展开
  const shackleBase: React.CSSProperties = {
    transformBox: 'view-box',
    transformOrigin: '12px 10.6px',
    transition: commonTransition,
  };

  // 闭合锁梁（active=false 时显示）
  const closedShackleStyle: React.CSSProperties = {
    ...shackleBase,
    opacity: active ? 0 : 1,
    transform: active
      ? 'scale(0.55) translateY(3px)'
      : 'scale(1) translateY(0px)',
  };

  // 打开锁梁（active=true 时显示）
  const openShackleStyle: React.CSSProperties = {
    ...shackleBase,
    opacity: active ? 1 : 0,
    transform: active
      ? 'scale(1) translateY(0px)'
      : 'scale(0.55) translateY(3px)',
  };

  return (
    <span
      className={classNames(
        'music-kit_svg-icon icon_lock-2-unlocked',
        className,
      )}
      onClick={onClick}
      aria-label={active ? '已解锁' : '已锁定'}
      aria-pressed={active}
    >
      <svg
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
        {/* 静止的锁体 */}
        <rect x="5.2" y="10.6" width="13.6" height="10.2" rx="2.2" />

        {/* 静止的中心锁孔圆点 */}
        <circle cx="12" cy="15.7" r="1.25" fill={color} stroke="none" />

        {/* 闭合锁梁 */}
        <path
          d="M 8.6 10.6 V 8.6 C 8.6 5.2 10.0 3.3 12 3.3 C 14.0 3.3 15.4 5.2 15.4 8.6 V 10.6"
          style={closedShackleStyle}
        />

        {/* 打开锁梁（右侧悬空） */}
        <path
          d="M 8.6 10.6 V 8.6 C 8.6 5.4 10.1 3.4 12.1 3.4 C 14.0 3.4 15.3 4.8 15.3 7.2"
          style={openShackleStyle}
        />
      </svg>
    </span>
  );
}
