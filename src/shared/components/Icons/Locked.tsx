import classNames from 'classnames';
import { IconProps } from './types';

export default function Locked({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_locked', className)}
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
        {/* <!-- 锁体圆角矩形 --> */}
        <rect x="6" y="10.5" width="12" height="8.5" rx="1.8" />
        {/* <!-- 中心锁孔圆点 --> */}
        <circle cx="12" cy="14.8" r="1.15" fill={color} stroke="none" />
        {/* <!-- 闭合锁梁 --> */}
        <path d="M 9 10.5 V 8.4 C 9 6.4 10.3 4.8 12 4.8 C 13.7 4.8 15 6.4 15 8.4 V 10.5" />
      </svg>
    </span>
  );
}
