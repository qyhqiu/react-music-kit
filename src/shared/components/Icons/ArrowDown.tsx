import classNames from 'classnames';
import { IconProps } from './types';

export default function ArrowDown({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_arrow-down', className)}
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
        <path d="M 6 9 L 12 15 L 18 9" />
      </svg>
    </span>
  );
}
