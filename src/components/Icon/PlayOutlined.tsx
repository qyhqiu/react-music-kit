import classNames from 'classnames';
import { IconProps } from './types';

export default function PlayOutlined({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_play-outlined', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 8.5 7.8 C 8.5 6.2 10.2 5.4 11.6 6.2 L 17.6 10.4 C 18.9 11.3 18.9 12.7 17.6 13.6 L 11.6 17.8 C 10.2 18.6 8.5 17.8 8.5 16.2 Z" />
      </svg>
    </span>
  );
}
