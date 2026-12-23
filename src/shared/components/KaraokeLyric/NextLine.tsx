import React, { memo } from 'react';
import { LyricLineData } from './CurrentLine';

interface Props {
  line: LyricLineData;
}

export const NextLine = memo(({ line }: Props) => {
  return (
    <div className="lyric-line-row next-line">
      <div className="lyric-bars-wrapper">
        {line.words.map((w, i) => (
          <div key={`${i}-${w.startTime}`} className="word-item next-word-item">
            {/* 占位，保证与上方文字对齐 */}
            <div className="progress-track invisible" />
            <span className="word-text next-text">{w.word}</span>
          </div>
        ))}
      </div>
    </div>
  );
});
