import BScroll from '@better-scroll/core';
import classNames from 'classnames';
import { getWordSweepProgress, parseYRC } from 'lyric-kit';
import { memo, useMemo, type CSSProperties } from 'react';

import MouseWheel from '@better-scroll/mouse-wheel';
import { useLyricScroll } from '../../../shared/_internal/hooks/useLyricScroll';

BScroll.use(MouseWheel);

import '../../../styles/variables.less';
import './style.less';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export interface YrcProps {
  /** 歌词原文（YRC 格式） */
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
    words: {
      word: string;
      startTime: number;
      endTime: number;
    }[];
    startTime: number;
    endTime: number;
  };
  active: boolean;
  /** 当前播放时间（毫秒）；非当前行传 0，保证 memo 命中 */
  currentTime: number;
}

const LyricLine = memo(function LyricLine({
  item,
  active,
  currentTime,
}: LyricLineProps) {
  return (
    <p className={classNames('lyric-line', { active })}>
      {item.words.map((w, i) => (
        <span
          key={i}
          className="line-word"
          data-text={w.word}
          style={
            {
              // 仅当前行计算逐字扫光进度，其余行固定为 0，避免无谓计算
              '--progress': active
                ? clamp(getWordSweepProgress(w, item.startTime, currentTime))
                : 0,
            } as CSSProperties
          }
        >
          {w.word}
        </span>
      ))}
    </p>
  );
});

export const Yrc = ({
  lyric = '',
  className = '',
  scrollStartLine = 0,
  offsetY = true,
  currentTimeMs = 0,
}: YrcProps) => {
  const list = useMemo(() => {
    if (!lyric) return [];

    try {
      return parseYRC(lyric).lines ?? [];
    } catch (error) {
      console.error('Failed to parse YRC lyrics:', error);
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
      className={classNames('music-kit-lyric-yrc-container', className)}
      ref={scrollRef}
    >
      <div ref={lyricLineRef}>
        {list.map((item, idx) => {
          const active = idx === currentLineNum;
          return (
            <LyricLine
              key={`${idx}-${item.startTime}`}
              item={item}
              active={active}
              // 非当前行传 0，保证 memo 命中：currentTime 高频更新时
              // 只有当前行的 props 变化，其余行不会重渲染
              currentTime={active ? currentTimeMs : 0}
            />
          );
        })}
      </div>
    </div>
  );
};
