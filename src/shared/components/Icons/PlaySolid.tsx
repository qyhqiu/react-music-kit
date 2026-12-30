import classNames from 'classnames';
import { IconProps } from './types';

export default function PlaySolid({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_play_solid', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill={color}
      >
        <path d="M 3.4 4.8 C 3.4 3.1 5.0 2.2 6.7 3.1 L 19.5 10.4 C 21.2 11.4 21.2 12.6 19.5 13.6 L 6.7 20.9 C 5.0 21.8 3.4 20.9 3.4 19.2 Z" />
      </svg>
    </span>
  );
}
