import classNames from 'classnames';
import { IconProps } from './types';

export default function Info({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_info', className)}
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
        <circle cx="12" cy="12" r="9" />
        {/* <!-- 顶部方点 --> */}
        <rect
          x="11.1"
          y="7"
          width="1.8"
          height="2.2"
          rx="0.3"
          fill={color}
          stroke="none"
        />
        {/* <!-- 下方竖线 --> */}
        <line x1="12" y1="10.9" x2="12" y2="16.6" />
      </svg>
    </span>
  );
}
