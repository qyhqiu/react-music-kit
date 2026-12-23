import classNames from 'classnames';
import { IconProps } from './types';

export default function PauseOutlined({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames(
        'music-kit_svg-icon icon_pause-outlined',
        className,
      )}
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
        <rect x="6.5" y="2.8" width="3.8" height="18.4" rx="1.9" />
        <rect x="13.7" y="2.8" width="3.8" height="18.4" rx="1.9" />
      </svg>
    </span>
  );
}
