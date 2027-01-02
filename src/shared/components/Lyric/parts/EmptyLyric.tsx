import classNames from 'classnames';
import type { CSSProperties } from 'react';

interface Props {
  className?: string;
  style?: CSSProperties;
}

export function EmptyLyric({ className = '', style }: Props) {
  return (
    <div
      className={classNames('music-kit-lyric-container', 'empty', className)}
      style={style}
    >
      <div className="empty-lyric__text">暂无歌词</div>
      <div className="empty-lyric__subtitle">纯音乐，请欣赏</div>
    </div>
  );
}
