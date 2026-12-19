import classNames from 'classnames';
import { IconProps } from './types';

export default function Lyric({ className, title, onClick, style }: IconProps) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={classNames('svg-icon icon_lyric', className)}
    >
      <svg
        style={style}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
      >
        {/* <!-- 气泡圆环（右下开口） --> */}
        <path
          d="M 18 15.1 A 7.2 7.2 0 1 0 10.2 18.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* <!-- 气泡尾巴 --> */}
        <path
          d="M 17.6 14.8 L 20 19"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* <!-- 居中“词”字 --> */}
        <text
          x="11.8"
          y="12.6"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="'PingFang SC', 'Microsoft YaHei', sans-serif"
          fontSize="11"
          fontWeight="400"
          fill="currentColor"
        >
          词
        </text>
      </svg>
    </span>
  );
}
