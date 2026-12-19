import classNames from 'classnames';
import { IconProps } from './types';

export default function Hq({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_hq', className)}
      onClick={onClick}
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
          stroke="currentColor"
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
          fill="currentColor"
          letterSpacing="0.6"
        >
          HQ
        </text>
      </svg>
    </span>
  );
}
