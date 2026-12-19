import classNames from 'classnames';
import { IconProps } from './types';

export default function Download({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_download', className)}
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
        {/* <!-- 向下箭头 --> */}
        <path d="M 12 4 V 15 M 8 11.5 L 12 15.5 L 16 11.5" />
        {/* <!-- 底部托盘 --> */}
        <path d="M 5 16.5 V 19 C 5 19.6 5.4 20 6 20 H 18 C 18.6 20 19 19.6 19 19 V 16.5" />
      </svg>
    </span>
  );
}
