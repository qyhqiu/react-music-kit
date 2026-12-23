import classNames from 'classnames';
import { IconProps } from './types';

export default function MusicWave({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_music-wave', className)}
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
        {/* <!-- 中间音符圆头 --> */}
        <circle cx="12" cy="14.8" r="2.1" />
        {/* <!-- 音符符干与顶部弯钩 --> */}
        <path d="M 13.8 14.2 L 13.1 8.0 C 13.0 7.4 13.5 7.1 14.4 7.2 L 16.2 7.7" />
        {/* <!-- 左侧两道声波 --> */}
        <path d="M 8.5 11.6 Q 6.8 14.1 8.5 16.6" />
        <path d="M 6.2 9.9 Q 3.6 14.0 6.2 18.2" />
        {/* <!-- 右侧两道声波 --> */}
        <path d="M 15.5 11.6 Q 17.2 14.1 15.5 16.6" />
        <path d="M 17.8 9.9 Q 20.4 14.0 17.8 18.2" />
      </svg>
    </span>
  );
}
