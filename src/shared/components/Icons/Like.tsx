import classNames from 'classnames';
import { IconProps } from './types';

export default function Like({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_like', className)}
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
        <path d="M 12 19.8 C 12 19.8 4 15 4 9.3 C 4 6.4 6.4 4 9.3 4 C 10.8 4 12 4.9 12 6.2 C 12 4.9 13.2 4 14.7 4 C 17.6 4 20 6.4 20 9.3 C 20 15 12 19.8 12 19.8 Z" />
      </svg>
    </span>
  );
}
