import classNames from 'classnames';
import { IconProps } from './types';

export default function HeadphonesWave({
  className,
  onClick,
  style,
  color = 'currentColor',
}: IconProps) {
  return (
    <span
      className={classNames(
        'music-kit_svg-icon icon_headphones-wave',
        className,
      )}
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
        {/* <!-- 顶部大圆弧头梁 --> */}
        <path d="M 4.6 15.2 V 11.6 C 4.6 7.4 7.8 4.4 12 4.4 C 16.2 4.4 19.4 7.4 19.4 11.6 V 15.2" />
        {/* <!-- 左耳罩 --> */}
        <rect x="4.6" y="15.2" width="3.2" height="4.8" rx="1" />
        {/* <!-- 右耳罩 --> */}
        <rect x="16.2" y="15.2" width="3.2" height="4.8" rx="1" />
        {/* <!-- 中心波形折线 --> */}
        <path d="M 9.8 15.8 L 11.3 14.2 L 12.7 15.6 L 14.4 13.8" />
      </svg>
    </span>
  );
}
