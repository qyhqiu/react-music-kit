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
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 2.8 5.2 C 2.8 3.5 4.5 2.4 6.2 3.3 L 19.2 10.4 C 21.0 11.4 21.0 12.6 19.2 13.6 L 6.2 20.7 C 4.5 21.6 2.8 20.5 2.8 18.8 Z" />
      </svg>
    </span>
  );
}
