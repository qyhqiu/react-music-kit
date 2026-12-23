import classNames from 'classnames';
import { IconProps } from './types';

export default function PlayCircle({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_play_circle', className)}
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
        <circle
          cx="12"
          cy="12"
          r="9.6"
          strokeDasharray="55.62 4.7"
          transform="rotate(56 12 12)"
        />
        <path d="M 8.6 7 L 16.6 12 L 8.6 17 Z" />
      </svg>
    </span>
  );
}
