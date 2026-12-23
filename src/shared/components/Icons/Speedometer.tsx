import classNames from 'classnames';
import { IconProps } from './types';

export default function Speedometer({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_speedometer', className)}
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
        {/* <!-- 右上开口圆弧 --> */}
        <path d="M 12 5.2 A 6.8 6.8 0 1 0 18.3 9.8" />
        {/* <!-- 顶部垂直刻度 --> */}
        <line x1="12" y1="5.2" x2="12" y2="8.1" />
        {/* <!-- 中心指针 --> */}
        <path d="M 12 12 L 16.2 8.8" strokeWidth="1.8" />
      </svg>
    </span>
  );
}
