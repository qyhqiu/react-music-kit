import classNames from 'classnames';
import { IconProps } from './types';

export default function Unlocked({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_unlocked', className)}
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
        {/* <!-- 锁体圆角矩形 --> */}
        <rect x="6" y="10.5" width="12" height="8.5" rx="1.8" />
        {/* <!-- 中心锁孔圆点 --> */}
        <circle cx="12" cy="14.8" r="1.15" fill="#222222" stroke="none" />
        {/* <!-- 打开的锁梁（左端连接，右端悬空） --> */}
        <path d="M 9 10.5 V 8.4 C 9 6.2 10.4 4.8 12.2 4.8 C 14 4.8 15.2 6.1 15.2 8.2" />
      </svg>
    </span>
  );
}
