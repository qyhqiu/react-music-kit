import classNames from 'classnames';
import { IconProps } from './types';

export default function PlayOutlined({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_play-outlined', className)}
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
        <path d="M 5.0 5.6 C 5.0 3.7, 6.2 2.8, 8.0 3.5 L 18.2 10.0 C 20.4 11.0, 20.4 13.0, 18.2 14.0 L 8.0 20.5 C 6.2 21.2, 5.0 20.3, 5.0 18.4 Z" />
      </svg>
    </span>
  );
}
