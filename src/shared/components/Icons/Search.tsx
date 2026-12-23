import classNames from 'classnames';
import { IconProps } from './types';

export default function Search({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_search', className)}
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
        <circle cx="11" cy="11" r="6.5" />
        <line x1="15.8" y1="15.8" x2="19.6" y2="19.6" />
      </svg>
    </span>
  );
}
