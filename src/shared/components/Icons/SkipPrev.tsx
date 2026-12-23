import classNames from 'classnames';
import { IconProps } from './types';

export default function SkipPrev({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_skip-prev', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill={color}
      >
        {/* <!-- 左侧竖条 --> */}
        <rect x="5.2" y="5.8" width="2.2" height="12.4" />
        {/* <!-- 向左三角形 --> */}
        <polygon points="18.2,5.8 18.2,18.2 9,12" />
      </svg>
    </span>
  );
}
