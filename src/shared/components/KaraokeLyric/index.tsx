import React, { useMemo } from 'react';

import classNames from 'classnames';
import { findLyricIndex, parseYRC } from 'lyric-kit';
import '../../../styles/variables.less';
import { CurrentLine } from './CurrentLine';
import { NextLine } from './NextLine';
import './style.less';

export interface KaraokeLyricProps {
  /** 歌词原文（YRC 格式） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
}

export const KaraokeLyric: React.FC<KaraokeLyricProps> = ({
  currentTimeMs = 0,
  lyric = '',
  className = '',
}) => {
  const list = useMemo(() => {
    if (!lyric) return [];
    try {
      return parseYRC(lyric).lines ?? [];
    } catch (error) {
      console.error('Failed to parse YRC lyrics:', error);
      return [];
    }
  }, [lyric]);

  // 定位当前行
  const currentIndex = useMemo(() => {
    if (list.length === 0) return 0;
    const idx = findLyricIndex(list, currentTimeMs);
    return Math.max(0, idx);
  }, [list, currentTimeMs]);

  const currentLine = list[currentIndex];
  const nextLine = list[currentIndex + 1];

  if (!currentLine)
    return (
      <div
        className={classNames('music-kit-karaoke-lyric-container', className)}
      />
    );

  return (
    <div className={classNames('music-kit-karaoke-lyric-container', className)}>
      {/* 第一槽位：当前行 */}
      <div className="slot-item current-slot">
        <CurrentLine line={currentLine} currentTime={currentTimeMs} />
      </div>

      {/* 第二槽位：下一行 */}
      <div className="slot-item next-slot">
        {nextLine ? <NextLine line={nextLine} /> : null}
      </div>
    </div>
  );
};
