import classNames from 'classnames';
import { IconProps } from './types';

export default function Downloaded({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_downloaded', className)}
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
        {/* <!-- 左上及左侧框（顶部中间留口） --> */}
        <path d="M 10 4.5 H 7.5 C 6 4.5 5 5.5 5 7 V 15.5 C 5 17 6 18 7.5 18 H 13.2" />
        {/* <!-- 右上及右侧框（右下留给对勾） --> */}
        <path d="M 14.5 4.5 H 16.5 C 18 4.5 19 5.5 19 7 V 12" />
        {/* <!-- 中间向下箭头 --> */}
        <path d="M 12 4.8 V 14 M 9 11.1 L 12 14.1 L 15 11.1" />
        {/* <!-- 右下角对勾 --> */}
        <path d="M 15.2 15.7 L 17 17.5 L 19.7 14.2" />
      </svg>
    </span>
  );
}
