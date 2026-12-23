import classNames from 'classnames';
import { IconProps } from './types';

export default function TvPlay({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_tv-play', className)}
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
        {/* <!-- 屏幕外框 --> */}
        <rect x="4" y="7.2" width="16" height="12.3" rx="2.2" />
        {/* <!-- 顶部天线 --> */}
        <path d="M 9.2 7.2 L 7.4 4.2 M 14.8 7.2 L 16.6 4.2" />
        {/* <!-- 内部实心播放三角 --> */}
        <path
          d="M 10.4 10.6 L 14.6 12.7 L 10.4 14.8 Z"
          fill={color}
          stroke="none"
        />
      </svg>
    </span>
  );
}
