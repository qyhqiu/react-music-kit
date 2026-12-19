import classNames from 'classnames';
import { IconProps } from './types';

export default function ArrowRight({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_arrow-right', className)}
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
        strokeLinejoin="round"
      >
        <path d="M 9 6 L 15 12 L 9 18" />
      </svg>
    </span>
  );
}
