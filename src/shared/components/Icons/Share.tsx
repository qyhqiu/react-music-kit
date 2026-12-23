import classNames from 'classnames';
import { IconProps } from './types';

export default function Share({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_share', className)}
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
        {/* <!-- 右上开口的圆角方框 --> */}
        <path d="M 11.5 5.5 H 7.5 C 5.6 5.5 4 7.1 4 9 V 16 C 4 17.9 5.6 19.5 7.5 19.5 H 15.5 C 17.4 19.5 19 17.9 19 16 V 12.5" />
        {/*  <!-- 内部向上弯曲的箭杆 --> */}
        <path d="M 9.5 14.5 C 10.5 11 12.3 9.2 16.5 8.5" />
        {/*  <!-- 箭头翼 --> */}
        <path d="M 13.5 5.5 L 17 8.5" />
      </svg>
    </span>
  );
}
