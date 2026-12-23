import classNames from 'classnames';
import { IconProps } from './types';

export default function CommentCount({
  className,
  onClick,
  style,
  color = 'currentColor',
  text = '3k',
}: IconProps) {
  return (
    <span
      className={classNames('music-kit_svg-icon icon_comment-count', className)}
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
        {/* <!-- 右上开口的圆角气泡 + 左下小尖角 --> */}
        <path d="M 12.2 5.5 H 7.5 C 6.1 5.5 5 6.6 5 8 V 17.4 L 4.4 19.2 L 7.2 18.2 H 16.2 C 17.6 18.2 18.8 17 18.8 15.6 V 11.2" />
        {/* <!-- 右上角 3k 文字 --> */}
        <text
          x="14"
          y="10.3"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="8.5"
          fontWeight="400"
          fill={color}
          stroke="none"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
