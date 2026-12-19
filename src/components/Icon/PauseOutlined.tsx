import classNames from 'classnames';
import { IconProps } from './types';

export default function PauseOutlined({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_pause-outlined', className)}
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
        <rect x="6.8" y="5.5" width="3.6" height="13" rx="1.5" />

        <rect x="13.6" y="5.5" width="3.6" height="13" rx="1.5" />
      </svg>
    </span>
  );
}
