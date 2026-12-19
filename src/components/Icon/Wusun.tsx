import classNames from 'classnames';
import { IconProps } from './types';

export default function Wusun({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_wusun', className)}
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
          fontFamily="'PingFang SC', 'Microsoft YaHei', sans-serif"
          fontSize="12"
          fontWeight="400"
          fill="currentColor"
          letterSpacing="0.5"
        >
          无损
        </text>
      </svg>
    </span>
  );
}
