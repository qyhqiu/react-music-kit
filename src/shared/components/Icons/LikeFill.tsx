import classNames from 'classnames';
import { IconProps } from './types';

export default function LikeFill({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_like-fill', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
      >
        <path
          d="M 12 20.5 C 11.6 20.2 3.5 14.8 3.5 8.8 C 3.5 5.9 5.8 3.8 8.5 3.8 C 10.2 3.8 11.4 4.8 12 6.1 C 12.6 4.8 13.8 3.8 15.5 3.8 C 18.2 3.8 20.5 5.9 20.5 8.8 C 20.5 14.8 12.4 20.2 12 20.5 Z"
          fill={color}
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
