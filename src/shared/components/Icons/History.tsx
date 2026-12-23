import classNames from 'classnames';
import { IconProps } from './types';

export default function History({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_history', className)}
      onClick={onClick}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* <!-- 右侧带缺口的外圆弧 --> */}
        <path d="M 17.4 17.6 A 8 8 0 1 1 19.5 10.2" />
        {/* <!-- 右上角箭头 --> */}
        <path d="M 17.8 8.6 L 19.6 10.5 L 17 11.8" />
        {/* <!-- 内部时针与分针 --> */}
        <path d="M 11.4 7.2 V 12 L 8.2 15.2" />
      </svg>
    </span>
  );
}
