import classNames from 'classnames';
import { IconProps } from './types';

export default function Lyric1({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_lyric-1', className)}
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
        {/* <!-- 平顶六边形外框 --> */}
        <path d="M 8.2 4.8 H 15.8 L 20 12 L 15.8 19.2 H 8.2 L 4 12 Z" />
        {/* <!-- 内部“词”字矢量笔画 --> */}
        <path d="M 8.2 8.8 L 8.9 9.5" strokeWidth="1" />
        <path d="M 7.5 10.9 H 8.8 V 14.6 L 9.8 13.6" strokeWidth="1" />
        <path
          d="M 10.8 8.6 H 16.1 V 15.5 C 16.1 15.9 15.7 16.0 14.8 15.8"
          strokeWidth="1"
        />
        <path d="M 11.3 10.7 H 14.6" strokeWidth="1" />
        <rect
          x="11.5"
          y="12.1"
          width="2.4"
          height="2.2"
          rx="0.2"
          strokeWidth="1"
        />
      </svg>
    </span>
  );
}
