import classNames from 'classnames';
import { IconProps } from './types';

export default function ZhiboLive({
  className,
  onClick,
  style,
  color = 'currentColor',
  text = 'LIVE',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_zhibo-live', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 24"
        width="48"
        height="24"
        fill="none"
      >
        <rect
          x="3"
          y="3"
          width="42"
          height="18"
          rx="3.5"
          stroke={color}
          strokeWidth="1"
        />
        <circle cx="9.2" cy="12" r="2.2" fill={color} />
        <text
          x="26.5"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="11.5"
          fontWeight="400"
          fill={color}
          letterSpacing="0.4"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
