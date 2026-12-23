import classNames from 'classnames';
import { IconProps } from './types';

export default function Single({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_single', className)}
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
        {/* <!-- 左侧椭圆弧 --> */}
        <path d="M 10 6.4 A 7.8 5.8 0 0 0 10 17.6" />
        {/* <!-- 底部箭头（向右） --> */}
        <path d="M 9.5 16.3 L 11.2 17.7 L 9.4 19.1" />

        {/* <!-- 右侧椭圆弧 --> */}
        <path d="M 14 17.6 A 7.8 5.8 0 0 0 14 6.4" />
        {/* <!-- 顶部箭头（向左） --> */}
        <path d="M 14.5 4.9 L 12.8 6.3 L 14.6 7.7" />

        {/* <!-- 中心数字 1 --> */}
        <path d="M 11.4 9.5 L 12.2 8.7 V 15.3" />
      </svg>
    </span>
  );
}
