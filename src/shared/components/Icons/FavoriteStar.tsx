import classNames from 'classnames';
import { IconProps } from './types';

export default function FavoriteStar({
  active = false,
  onClick,
  className = '',
  color = 'currentColor',
  activeColor = '#FFB800', // 收藏高亮色，可按需改红/金
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const commonTransition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`;

  // 五角星路径（空心与实心共用，保证轮廓完全一致）
  const starPath =
    'M 12 3.1 L 14.5 8.7 L 20.7 9.5 L 16.1 13.7 L 17.3 19.9 L 12 16.8 L 6.7 19.9 L 7.9 13.7 L 3.3 9.5 L 9.5 8.7 Z';

  const baseTransform: React.CSSProperties = {
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition: commonTransition,
  };

  // 空心星（未激活显示）
  const outlineStyle: React.CSSProperties = {
    ...baseTransform,
    opacity: active ? 0 : 1,
    transform: active ? 'scale(0.45)' : 'scale(1)',
  };

  // 实心星（激活显示）
  const filledStyle: React.CSSProperties = {
    ...baseTransform,
    opacity: active ? 1 : 0,
    transform: active ? 'scale(1)' : 'scale(0.45)',
  };

  return (
    <span
      className={classNames('music-kit_svg-icon icon_favoriteStar', className)}
      onClick={onClick}
      aria-label={active ? '取消收藏' : '收藏'}
      aria-pressed={active}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
      >
        {/* 空心五角星 */}
        <path
          d={starPath}
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={outlineStyle}
        />

        {/* 实心五角星 */}
        <path
          d={starPath}
          fill={activeColor}
          stroke={activeColor}
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={filledStyle}
        />
      </svg>
    </span>
  );
}
