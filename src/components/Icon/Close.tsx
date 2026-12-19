import classNames from 'classnames';
import { IconProps } from './types';

export default function Close({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_close', className)}
      onClick={onClick}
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
      >
        <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
        <line x1="17.5" y1="6.5" x2="6.5" y2="17.5" />
      </svg>
    </span>
  );
}
