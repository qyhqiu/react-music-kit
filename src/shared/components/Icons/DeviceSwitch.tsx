import classNames from 'classnames';
import { IconProps } from './types';

export default function DeviceSwitch({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_device-switch', className)}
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
        {/* <!-- 左侧竖屏主体 --> */}
        <rect x="4.8" y="5.2" width="8" height="15.6" rx="1.8" />
        {/* <!-- 左上听筒短横 --> */}
        <line x1="7.8" y1="8.0" x2="9.8" y2="8.0" />
        {/* <!-- 右下副屏框 --> */}
        <path d="M 12.8 12.2 H 17.4 C 18.5 12.2 19.4 13.1 19.4 14.2 V 19 C 19.4 20.1 18.5 20.8 17.4 20.8 H 12.8" />
        {/* <!-- 右上弯箭头 --> */}
        <path d="M 14.8 6.4 C 16.8 7.1 18.1 8.7 18.5 11.1" />
        <path d="M 16.7 10.5 L 18.5 11.3 L 19.3 9.4" />
      </svg>
    </span>
  );
}
