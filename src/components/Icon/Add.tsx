import classNames from 'classnames';
import { IconProps } from './types';

export default function Add({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_add', className)}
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
        <path d="M 12 5 V 19 M 5 12 H 19" />
      </svg>
    </span>
  );
}
