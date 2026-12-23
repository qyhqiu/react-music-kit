import classNames from 'classnames';
import { IconProps } from './types';

export default function PauseCircle({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_pause-circle', className)}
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
        <line x1="9.3" y1="7" x2="9.3" y2="17" />
        <line x1="14.7" y1="7" x2="14.7" y2="17" />
      </svg>
    </span>
  );
}
