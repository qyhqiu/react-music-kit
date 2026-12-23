import classNames from 'classnames';
import { IconProps } from './types';

export default function Like2DisLike({
  active = false,
  onClick,
  style,
  className = '',
  color = 'currentColor',
  activeColor = '#FF0000',
}: IconProps) {
  const duration = '0.5s';
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const commonTransition = `opacity ${duration} ${easing}, transform ${duration} ${easing}`;

  // 统一心形路径（空心与实心共用，保证轮廓完全一致）
  const heartPath =
    'M 12 20.5 C 11.6 20.2 3.5 14.8 3.5 8.8 C 3.5 5.9 5.8 3.8 8.5 3.8 C 10.2 3.8 11.4 4.8 12 6.1 C 12.6 4.8 13.8 3.8 15.5 3.8 C 18.2 3.8 20.5 5.9 20.5 8.8 C 20.5 14.8 12.4 20.2 12 20.5 Z';

  const baseTransform: React.CSSProperties = {
    transformBox: 'view-box',
    transformOrigin: '12px 12px',
    transition: commonTransition,
  };

  // 空心爱心（未激活显示）
  const outlineStyle: React.CSSProperties = {
    ...baseTransform,
    opacity: active ? 0 : 1,
    transform: active ? 'scale(0.45)' : 'scale(1)',
  };

  // 实心红心（激活显示）
  const filledStyle: React.CSSProperties = {
    ...baseTransform,
    opacity: active ? 1 : 0,
    transform: active ? 'scale(1)' : 'scale(0.45)',
  };

  return (
    <span
      className={classNames(
        'music-kit_svg-icon icon_like-2-dislike',
        className,
      )}
      onClick={onClick}
      aria-label={active ? '取消收藏' : '收藏'}
      aria-pressed={active}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
      >
        {/* 空心爱心 */}
        <path
          d={heartPath}
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={outlineStyle}
        />

        {/* 实心红心 */}
        <path
          d={heartPath}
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
