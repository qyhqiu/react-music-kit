import classNames from 'classnames';
import { IconProps } from './types';

export default function Sq({
  className,
  onClick,
  style,
  color = 'currentColor',
  text = 'SQ',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_sq', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 40 24"
        width="40"
        height="24"
        fill="none"
      >
        <rect
          x="3"
          y="3"
          width="34"
          height="18"
          rx="3.5"
          stroke={color}
          strokeWidth="1"
        />
        <text
          x="20"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="13"
          fontWeight="400"
          fill={color}
          letterSpacing="0.6"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
