import classNames from 'classnames';
import { IconProps } from './types';

export default function VolumeMuted({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_volume-muted', className)}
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
        {/* <!-- 喇叭主体 --> */}
        <path d="M 3.5 9.5 H 7 L 11.5 5 V 19 L 7 14.5 H 3.5 Z" />
        {/* <!-- 静音叉号 --> */}
        <path d="M 15 9.5 L 19.5 14" />
        <path d="M 19.5 9.5 L 15 14" />
      </svg>
    </span>
  );
}
