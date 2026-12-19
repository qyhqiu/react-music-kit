import classNames from 'classnames';
import { IconProps } from './types';

export default function Comment({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_comment', className)}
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
        {/* <!-- 圆角气泡外框及底部小尖角 --> */}
        <path d="M 7 5.5 H 17 C 18.1 5.5 19 6.4 19 7.5 V 13 C 19 14.1 18.1 15 17 15 H 13.8 L 12 17.5 L 10.2 15 H 7 C 5.9 15 5 14.1 5 13 V 7.5 C 5 6.4 5.9 5.5 7 5.5 Z" />

        {/* <!-- 内部两个圆点 --> */}
        <circle cx="9.8" cy="10.2" r="0.95" fill="#616161" stroke="none" />
        <circle cx="13.8" cy="10.2" r="0.95" fill="#616161" stroke="none" />
      </svg>
    </span>
  );
}
