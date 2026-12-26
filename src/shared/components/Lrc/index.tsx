import { memo, useMemo } from 'react';

import BScroll from '@better-scroll/core';

import MouseWheel from '@better-scroll/mouse-wheel';
import classNames from 'classnames';
import { parseLRC } from 'lyric-kit';

import { useLyricScroll } from '../../../shared/_internal/hooks/useLyricScroll';

BScroll.use(MouseWheel);

import '../../../styles/variables.less';
import './style.less';

export interface LrcProps {
  /** 歌词原文（LRC 格式） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /**
   * 从第几行（0-based）开始触发自动滚动，默认 0 表示第一行就滚动。
   */
  scrollStartLine?: number;
  /**
   * 传给 scrollToElement 的 offsetY：
   * - true（默认）：滚到目标元素的中心位置
   * - 数字：相对于目标元素的纵轴像素偏移（负值向上偏移）
   */
  offsetY?: boolean | number;
}

interface LyricLineProps {
  item: {
    words: { word: string }[];
    startTime: number;
  };
  active: boolean;
}

const LyricLine = memo(function LyricLine({ item, active }: LyricLineProps) {
  return (
    <p className={classNames('lyric-line', { active })}>
      {item.words.map((w, i) => (
        <span key={i} className="line-word" data-text={w.word}>
          {w.word}
        </span>
      ))}
    </p>
  );
});

export const Lrc = ({
  lyric = '',
  className = '',
  scrollStartLine = 0,
  currentTimeMs = 0,
  offsetY = true,
}: LrcProps) => {
  const list = useMemo(() => {
    if (!lyric) return [];

    try {
      return parseLRC(lyric).lines ?? [];
    } catch (error) {
      console.error('Failed to parse LRC lyrics:', error);
      return [];
    }
  }, [lyric]);

  const { scrollRef, lyricLineRef, currentLineNum } = useLyricScroll({
    lines: list,
    currentTimeMs,
    scrollStartLine,
    offsetY,
  });

  return (
    <div
      className={classNames('music-kit-lyric-lrc-container', className)}
      ref={scrollRef}
    >
      <div ref={lyricLineRef}>
        {list.map((item, idx) => (
          <LyricLine
            key={`${idx}-${item.startTime}`}
            item={item}
            active={currentLineNum === idx}
          />
        ))}
      </div>
    </div>
  );
};
