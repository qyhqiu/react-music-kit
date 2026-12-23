import classNames from 'classnames';
import { IconProps } from './types';

export default function MusicList({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_music-list', className)}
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
        {/* <!-- 音符圆头 --> */}
        <circle cx="6.7" cy="13.6" r="2.1" />
        {/* <!-- 音符符干与顶部弯钩 --> */}
        <path d="M 8.8 13.6 V 7.6 C 8.8 6.1 9.8 5.1 11.9 4.8" />
        {/* <!-- 上方横线 --> */}
        <line x1="12.5" y1="13.6" x2="19.6" y2="13.6" />
        {/* <!-- 下方横线 --> */}
        <line x1="5.8" y1="18.7" x2="19.6" y2="18.7" />
      </svg>
    </span>
  );
}
