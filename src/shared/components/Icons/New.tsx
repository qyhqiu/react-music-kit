import classNames from 'classnames';
import { IconProps } from './types';

export default function New({
  className,
  onClick,
  style,
  color = 'currentColor',
  text = 'NEW',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_new', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 46 24"
        width="46"
        height="24"
        fill="none"
      >
        <rect
          x="3"
          y="3"
          width="40"
          height="18"
          rx="3.5"
          stroke={color}
          strokeWidth="1"
        />
        <text
          x="23"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="12.5"
          fontWeight="400"
          fill={color}
          letterSpacing="0.3"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
