import classNames from 'classnames';
import { IconProps } from './types';

export default function SkipNext({
  className,
  title,
  onClick,
  style,
}: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_skip-next', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="currentColor"
      >
        {/* <!-- 向右三角形 --> */}
        <polygon points="5.8,5.8 5.8,18.2 15,12" />
        {/* <!-- 右侧竖条 --> */}
        <rect x="16.6" y="5.8" width="2.2" height="12.4" />
      </svg>
    </span>
  );
}
