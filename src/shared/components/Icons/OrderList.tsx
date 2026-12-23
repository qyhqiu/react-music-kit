import classNames from 'classnames';
import { IconProps } from './types';

export default function OrderList({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_list', className)}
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
        {/* <!-- 上方箭头线 --> */}
        <path d="M 5 9 H 19" />
        <path d="M 16.5 6.8 L 19 9 L 16.8 11.2" />
        {/* <!-- 下方箭头线 --> */}
        <path d="M 5 15 H 19" />
        <path d="M 16.5 12.8 L 19 15 L 16.8 17.2" />
      </svg>
    </span>
  );
}
