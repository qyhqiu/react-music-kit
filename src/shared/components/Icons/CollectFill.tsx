import classNames from 'classnames';
import { IconProps } from './types';

export default function CollectFill({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_collect-fill', className)}
      onClick={onClick}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
      >
        <path
          d="M 12 3.1 L 14.5 8.7 L 20.7 9.5 L 16.1 13.7 L 17.3 19.9 L 12 16.8 L 6.7 19.9 L 7.9 13.7 L 3.3 9.5 L 9.5 8.7 Z"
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
