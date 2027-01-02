import classNames from 'classnames';
import { getWordSweepProgress, type LyricLine } from 'lyric-kit';
import { memo, type CSSProperties } from 'react';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

interface Props {
  item: LyricLine;
  active: boolean;
  /** 已按 offsetMs 校准的当前时间（毫秒）；非当前行传 0，保证 memo 命中 */
  currentTime: number;
}

export const WordLyricLine = memo(function WordLyricLine({
  item,
  active,
  currentTime,
}: Props) {
  const words = item.words;

  return (
    <p className={classNames('lyric-line', 'lyric-line--word', { active })}>
      {words.map((w, i) => {
        const word = {
          word: w.word,
          startTime: w.startTime ?? item.startTime,
          endTime: w.endTime ?? item.endTime ?? item.startTime,
        };

        return (
          <span
            key={`${i}-${word.startTime}`}
            className="line-word"
            data-text={word.word}
            style={
              {
                '--progress': active
                  ? clamp(
                      getWordSweepProgress(word, item.startTime, currentTime),
                    )
                  : 0,
              } as CSSProperties
            }
          >
            {word.word}
          </span>
        );
      })}
    </p>
  );
});
