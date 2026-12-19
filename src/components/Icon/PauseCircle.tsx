import classNames from 'classnames';
import { IconProps } from './types';

export default function PauseCircle({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_pause-circle', className)}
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
        {/* <!-- 右下小缺口圆环（缺口约25°） --> */}
        <path d="M 17.5 18.6 A 8.6 8.6 0 1 1 19.8 15.6" />
        {/* <!-- 内部双竖线 --> */}
        <line x1="10.2" y1="8.2" x2="10.2" y2="15.8" />
        <line x1="13.8" y1="8.2" x2="13.8" y2="15.8" />
      </svg>
    </span>
  );
}
