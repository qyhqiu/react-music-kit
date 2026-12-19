import classNames from 'classnames';
import { IconProps } from './types';

export default function Album({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_album', className)}
      onClick={onClick}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
      >
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1" />

        <path
          d="M 7.8 12 A 4.2 4.2 0 0 1 12 7.8"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />

        <circle cx="12" cy="12" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}
