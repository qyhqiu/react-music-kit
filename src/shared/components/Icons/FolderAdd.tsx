import classNames from 'classnames';
import { IconProps } from './types';

export default function FolderAdd({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_folder-add', className)}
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
        {/* <!-- 文件夹主体 --> */}
        <rect x="4.5" y="7.8" width="15" height="11.4" rx="2.4" />
        {/* <!-- 顶部向右下倾斜的折叠翻盖 --> */}
        <path d="M 7.3 7.8 V 6.1 C 7.3 4.7 8.4 4.0 9.7 4.3 L 17.2 6.2 C 18.0 6.4 18.5 6.9 18.5 7.8" />
        {/* <!-- 居中加号 --> */}
        <path d="M 12 11.1 V 15.9 M 9.6 13.5 H 14.4" />
      </svg>
    </span>
  );
}
