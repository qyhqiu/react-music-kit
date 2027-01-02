import classNames from 'classnames';
import { findLyricIndex, parseLyric } from 'lyric-kit';
import React, { useMemo } from 'react';

import '../../../styles/variables.less';
import { CurrentLine } from './CurrentLine';
import { NextLine } from './NextLine';
import './style.less';

export interface KaraokeLyricProps {
  /** 歌词原文（LRC / Enhanced LRC / YRC / KRC / QRC 均可） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /** 行内样式，可传 CSS 变量做尺寸微调 */
  style?: React.CSSProperties;
  /** 歌词整体时间偏移校准（毫秒） */
  offsetMs?: number;
}

export const KaraokeLyric: React.FC<KaraokeLyricProps> = ({
  currentTimeMs = 0,
  lyric = '',
  className = '',
  style,
  offsetMs = 0,
}) => {
  const list = useMemo(() => {
    if (!lyric) return [];
    try {
      return parseLyric(lyric)?.lines ?? [];
    } catch (error) {
      console.error('Failed to parse lyrics:', error);
      return [];
    }
  }, [lyric]);

  const adjustedTimeMs = currentTimeMs - offsetMs;

  const currentIndex = useMemo(() => {
    if (list.length === 0) return 0;
    const idx = findLyricIndex(list, adjustedTimeMs);
    return Math.max(0, idx);
  }, [list, adjustedTimeMs]);

  const currentLine = list[currentIndex];
  const nextLine = list[currentIndex + 1];

  if (!currentLine) {
    return (
      <div
        className={classNames('music-kit-karaoke-lyric-container', className)}
        style={style}
      />
    );
  }

  return (
    <div
      className={classNames('music-kit-karaoke-lyric-container', className)}
      style={style}
    >
      <div className="slot-item current-slot">
        <CurrentLine line={currentLine} currentTime={adjustedTimeMs} />
      </div>

      <div className="slot-item next-slot">
        {nextLine ? <NextLine line={nextLine} /> : null}
      </div>
    </div>
  );
};
