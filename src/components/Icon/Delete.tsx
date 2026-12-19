import classNames from 'classnames';
import { IconProps } from './types';

export default function Delete({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      className={classNames('svg-icon icon_delete', className)}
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
        {/* <!-- 桶盖 --> */}
        <path d="M 4.5 6.5 H 19.5" />
        <path d="M 9 6.5 V 4.5 H 15 V 6.5" />
        {/* <!-- 桶身 --> */}
        <path d="M 6.5 6.5 L 7.2 19 C 7.25 19.8 7.8 20.5 8.6 20.5 H 15.4 C 16.2 20.5 16.75 19.8 16.8 19 L 17.5 6.5" />
        {/* <!-- 内部两条竖线 --> */}
        <path d="M 10.2 10.5 V 16.5 M 13.8 10.5 V 16.5" />
      </svg>
    </span>
  );
}
