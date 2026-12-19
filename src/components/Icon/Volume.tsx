import classNames from 'classnames';
import { IconProps } from './types';

export default function Volume({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_volume-on', className)}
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
        {/* <!-- 喇叭主体 --> */}
        <path d="M 4 9.5 H 7.5 L 12 5 V 19 L 7.5 14.5 H 4 Z" />
        {/* <!-- 内侧声波 --> */}
        <path d="M 15.2 9.5 A 3.8 3.8 0 0 1 15.2 14.5" />
        {/* <!-- 外侧声波 --> */}
        <path d="M 18 6.8 A 7.2 7.2 0 0 1 18 17.2" />
      </svg>
    </span>
  );
}
