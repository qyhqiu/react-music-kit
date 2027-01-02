import BScroll from '@better-scroll/core';
import type {} from '@better-scroll/mouse-wheel';
import MouseWheel from '@better-scroll/mouse-wheel';
import { hasWordTiming, parseLyric, type LyricResult } from 'lyric-kit';
import { useMemo } from 'react';

import { EmptyLyric } from './parts/EmptyLyric';
import { ScrollLyric } from './parts/ScrollLyric';
import './style.less';
import type { LyricProps } from './types';

BScroll.use(MouseWheel);

export type { LyricProps } from './types';

const EMPTY_RESULT: LyricResult = { lines: [], metadata: {} };

export const Lyric = ({
  lyric = '',
  currentTimeMs = 0,
  className = '',
  style,
  ...rest
}: LyricProps) => {
  const result = useMemo<LyricResult>(() => {
    if (!lyric) return EMPTY_RESULT;

    try {
      return parseLyric(lyric) ?? EMPTY_RESULT;
    } catch (error) {
      console.error('Failed to parse lyrics:', error);
      return EMPTY_RESULT;
    }
  }, [lyric]);

  const { lines, metadata } = result;

  // timingMode 为解析器权威结论；缺失时用 hasWordTiming 兜底
  const wordTiming = useMemo(() => {
    if (!lines.length) return false;
    if (metadata.timingMode) return metadata.timingMode === 'Word';
    return hasWordTiming(lines);
  }, [lines, metadata.timingMode]);

  if (!lines.length) {
    return <EmptyLyric className={className} style={style} />;
  }

  return (
    <ScrollLyric
      {...rest}
      list={lines}
      wordTiming={wordTiming}
      currentTimeMs={currentTimeMs}
      className={className}
      style={style}
    />
  );
};

export default Lyric;
