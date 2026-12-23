import classNames from 'classnames';
import { IconProps } from './types';

export default function Setting({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_setting', className)}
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
        <path
          d="M 17.3 12
           C 17.68 13.14, 18.98 15.11, 18.58 15.8
           C 18.18 16.49, 15.83 16.35, 14.65 16.59
           C 13.85 17.49, 12.8 19.6, 12 19.6
           C 11.2 19.6, 10.15 17.49, 9.35 16.59
           C 8.17 16.35, 5.82 16.49, 5.42 15.8
           C 5.02 15.11, 6.32 13.14, 6.7 12
           C 6.32 10.86, 5.02 8.89, 5.42 8.2
           C 5.82 7.51, 8.17 7.65, 9.35 7.41
           C 10.15 6.51, 11.2 4.4, 12 4.4
           C 12.8 4.4, 13.85 6.51, 14.65 7.41
           C 15.83 7.65, 18.18 7.51, 18.58 8.2
           C 18.98 8.89, 17.68 10.86, 17.3 12 Z"
        />

        <circle cx="12" cy="12" r="2.1" />
      </svg>
    </span>
  );
}
