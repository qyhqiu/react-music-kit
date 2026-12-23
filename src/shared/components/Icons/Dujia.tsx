import classNames from 'classnames';
import { IconProps } from './types';

export default function Dujia({
  className,
  onClick,
  style,
  color = 'currentColor',
  text = '独家',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_dujia', className)}
      onClick={onClick}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 42 24"
        width="42"
        height="24"
        fill="none"
      >
        <rect
          x="3"
          y="3"
          width="36"
          height="18"
          rx="3.5"
          stroke={color}
          strokeWidth="1"
        />
        <text
          x="21"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="'PingFang SC', 'Microsoft YaHei', sans-serif"
          fontSize="12"
          fontWeight="400"
          fill={color}
          letterSpacing="0.5"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
