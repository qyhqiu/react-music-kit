import React, { memo, useMemo } from 'react';

import { getWordSweepProgress } from 'lyric-kit';
import { ProgressSpark } from './ProgressSpark';

interface LyricWord {
  word: string;
  startTime: number;
  endTime: number;
}
export interface LyricLineData {
  words: LyricWord[];
  startTime: number;
  endTime: number;
}

interface Props {
  line: LyricLineData;
  currentTime: number;
}

export const CurrentLine = memo(({ line, currentTime }: Props) => {
  // 计算每个字的时长比例作为 flex-grow
  const wordWeights = useMemo(() => {
    const firstStart = line.words[0]?.startTime || line.startTime;
    const lastEnd = line.words[line.words.length - 1]?.endTime || line.endTime;
    const duration = Math.max(lastEnd - firstStart, 1);

    return line.words.map((w) => {
      const wDur = w.endTime - w.startTime;
      return wDur > 0 ? wDur / duration : 1 / line.words.length;
    });
  }, [line]);

  return (
    <div className="lyric-line-row active-line">
      <div className="lyric-bars-wrapper">
        {/* --- 逐字进度条与文字 --- */}
        {line.words.map((w, i) => {
          const progress = getWordSweepProgress(w, w.startTime, currentTime);

          return (
            <div
              key={`${i}-${w.startTime}`}
              className="word-item"
              style={{ '--grow-ratio': wordWeights[i] } as React.CSSProperties}
            >
              <div className="progress-track">
                {/* 进度条填充 */}
                <div
                  className="progress-fill"
                  style={{ '--progress': progress } as React.CSSProperties}
                />

                {/* SVG 特效，带星星 */}
                {progress > 0 && progress < 1 && (
                  <div
                    className="spark-positioner"
                    style={{ '--progress': progress } as React.CSSProperties}
                  >
                    <ProgressSpark />
                  </div>
                )}
              </div>

              <span
                className="word-text active-text"
                data-text={w.word}
                style={{ '--progress': progress } as React.CSSProperties}
              >
                {w.word}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
