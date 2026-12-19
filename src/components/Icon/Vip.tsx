import classNames from 'classnames';
import { IconProps } from './types';

export default function Vip({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_vip', className)}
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
          stroke="currentColor"
          strokeWidth="1"
        />
        <text
          x="21"
          y="12.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="13"
          fontWeight="400"
          fill="currentColor"
          letterSpacing="0.8"
        >
          VIP
        </text>
      </svg>
    </span>
  );
}
