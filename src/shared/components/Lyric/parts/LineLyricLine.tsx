import classNames from 'classnames';
import type { LyricLine } from 'lyric-kit';
import { memo } from 'react';

interface Props {
  item: LyricLine;
  active: boolean;
}

/** 行级渲染（LRC）：整行高亮，不计算词级进度，memo 只依赖 active */
export const LineLyricLine = memo(function LineLyricLine({
  item,
  active,
}: Props) {
  const words = item.words?.length
    ? item.words
    : [{ word: '', startTime: item.startTime, endTime: item.endTime }];

  return (
    <p className={classNames('lyric-line', { active })}>
      {words.map((w, i) => (
        <span key={i} className="line-word" data-text={w.word}>
          {w.word}
        </span>
      ))}
    </p>
  );
});
