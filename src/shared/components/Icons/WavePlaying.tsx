import classNames from 'classnames';
import { IconProps } from './types';

export default function WavePlaying({
  active = false,
  className = '',
  color = 'currentColor',
  onClick,
}: IconProps) {
  return (
    <span
      aria-label={active ? '暂停' : '播放'}
      aria-pressed={active}
      onClick={onClick}
      className={classNames('music-kit_svg-icon icon_wave', className)}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill={color}
        className={classNames(
          'musick-kit_svg-icon icon_wave',
          {
            'is-paused': !active,
          },
          className,
        )}
      >
        <style>{`
        .wave-bar {
          transform-box: fill-box;
          transform-origin: center bottom;
          animation: wave-bounce 0.9s ease-in-out infinite;
        }
        .wave-bar-1 { animation-delay: 0s; }
        .wave-bar-2 { animation-delay: -0.3s; }
        .wave-bar-3 { animation-delay: -0.6s; }
        @keyframes wave-bounce {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.35); }
        }
        .is-paused .wave-bar {
          animation-play-state: paused;
        }
      `}</style>
        <rect
          className="wave-bar wave-bar-1"
          x="5"
          y="10"
          width="3.2"
          height="9"
          rx="1"
        />
        <rect
          className="wave-bar wave-bar-2"
          x="10.4"
          y="5"
          width="3.2"
          height="14"
          rx="1"
        />
        <rect
          className="wave-bar wave-bar-3"
          x="15.8"
          y="12.5"
          width="3.2"
          height="6.5"
          rx="1"
        />
      </svg>
    </span>
  );
}
