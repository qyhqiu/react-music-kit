import classNames from 'classnames';
import { IconProps } from './types';

export default function PauseSolid({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_pause_solid', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill={color}
      >
        <rect x="6.4" y="2.7" width="3.8" height="18.6" rx="1.9" />
        <rect x="13.8" y="2.7" width="3.8" height="18.6" rx="1.9" />
      </svg>
    </span>
  );
}
