import classNames from 'classnames';
import { IconProps } from './types';

export default function Clock({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_clock', className)}
      onClick={onClick}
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
        {/* <!-- 顶部横条按钮 --> */}
        <line x1="9.2" y1="5.2" x2="14.8" y2="5.2" />
        {/* <!-- 表盘圆环 --> */}
        <circle cx="12" cy="13.8" r="7.2" />
        {/* <!-- 指针 --> */}
        <path d="M 12 10.2 V 13.8 L 14.5 15.8" />
      </svg>
    </span>
  );
}
