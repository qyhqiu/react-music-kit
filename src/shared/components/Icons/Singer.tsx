import classNames from 'classnames';
import { IconProps } from './types';

export default function Singer({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_singer', className)}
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
        {/* <!-- 头部圆 --> */}
        <circle cx="12" cy="8.0" r="3.9" />
        {/* <!-- 肩膀拱形 --> */}
        <path d="M 5.2 19.6 C 5.6 15.4 8.2 13.6 12 13.6 C 15.8 13.6 18.4 15.4 18.8 19.6" />
        {/* <!-- 中心麦克风胶囊 + 竖线 --> */}
        <rect x="10.7" y="13.2" width="2.6" height="4.2" rx="1.3" />
        <line x1="12" y1="17.4" x2="12" y2="20.2" />
      </svg>
    </span>
  );
}
