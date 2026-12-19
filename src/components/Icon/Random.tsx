import classNames from 'classnames';
import { IconProps } from './types';

export default function Random({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_random', className)}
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
        {/* <!-- 交叉曲线 --> */}
        <path d="M 4 8.5 C 10 8.5 10 15.5 16 15.5 H 19.5" />
        <path d="M 4 15.5 C 10 15.5 10 8.5 16 8.5 H 19.5" />
        {/* <!-- 右上箭头 --> */}
        <path d="M 16.5 6.8 L 19.5 8.5 L 17 10.5" />
        {/* <!-- 右下箭头 --> */}
        <path d="M 17 13.5 L 19.5 15.5 L 16.5 17.2" />
      </svg>
    </span>
  );
}
