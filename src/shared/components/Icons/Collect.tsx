import classNames from 'classnames';
import { IconProps } from './types';

export default function Collect({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_collect', className)}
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
        <polygon points="12,4.7 14.23,9.43 19.42,10.09 15.58,13.7 16.58,18.81 12,16.2 7.42,18.81 8.42,13.7 4.58,10.09 9.77,9.43" />
      </svg>
    </span>
  );
}
