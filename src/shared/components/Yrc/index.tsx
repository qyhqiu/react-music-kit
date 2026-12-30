import BScroll from '@better-scroll/core';
import classNames from 'classnames';
import { getWordSweepProgress, parseYRC } from 'lyric-kit';
import { memo, useMemo, type CSSProperties } from 'react';

import MouseWheel from '@better-scroll/mouse-wheel';
import {
  useLyricScroll,
  type BScrollOptions,
  type ManualScrollConfig,
} from '../../../shared/_internal/hooks/useLyricScroll';
import { formatSeconds } from '../../../utils/format';
import { Icon } from '../Icons';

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
  /** 行内样式，可传 CSS 变量做尺寸微调 */
  style?: React.CSSProperties;
  /**
   * 从第几行（0-based）开始解除顶部锁定、允许跟随滚动，默认 0。
   * 只控制“何时开始跟随”，落点方式由 offsetY 决定（详见 useLyricScroll）。
   */
  scrollStartLine?: number;
  /**
   * 对齐方式：true 居中（默认，到中线才滚并居中）/ false 贴顶（到 scrollStartLine 立刻贴顶）/ 数字相对中心偏移。
   */
  offsetY?: boolean | number;
  /** 歌词整体时间偏移校准（毫秒），±100ms 步进 */
  offsetMs?: number;
  /** 手动滚动定位条配置，默认关闭 */
  manualScroll?: boolean | ManualScrollConfig;
  /** 定位条播放按钮 seek 回调 */
  /** 点击定位条播放按钮 seek 回调（音频时间，秒，已含 offsetMs 校准） */
  onSeek?: (timeSeconds: number) => void;
  /** BScroll 配置覆盖 */
  bscrollOptions?: BScrollOptions;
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
  style,
  scrollStartLine = 0,
  offsetY = true,
  offsetMs = 0,
  manualScroll = false,
  onSeek,
  bscrollOptions,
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

  const {
    scrollRef,
    lyricLineRef,
    currentLineNum,
    previewLineNum,
    previewTop,
    manualEnabled,
    showTime,
    showPlayButton,
    seekToPreview,
  } = useLyricScroll({
    lines: list,
    currentTimeMs,
    scrollStartLine,
    offsetY,
    offsetMs,
    manualScroll,
    onSeek,
    bscrollOptions,
  });

  const previewItem = previewLineNum >= 0 ? list[previewLineNum] : null;
  const barVisible = manualEnabled && !!previewItem && previewTop !== null;

  if (!list.length) {
    return (
      <div className="music-kit-lyric-yrc-container empty">
        <div className="empty-lyric__text">暂无歌词</div>
        <div className="empty-lyric__subtitle">纯音乐，请欣赏</div>
      </div>
    );
  }

  return (
    <div
      className={classNames('music-kit-lyric-yrc-container', className, {
        'manual-enabled': manualEnabled,
      })}
      style={style}
    >
      <div className="music-kit-lyric-scroll" ref={scrollRef}>
        <div className="lyric-scroll-content">
          <div ref={lyricLineRef} className="lyric-list-inner">
            {list.map((item, idx) => {
              const active = idx === currentLineNum;
              return (
                <LyricLine
                  key={`${idx}-${item.startTime}`}
                  item={item}
                  active={active}
                  currentTime={active ? currentTimeMs : 0}
                />
              );
            })}
          </div>
        </div>
      </div>

      {barVisible && previewTop !== null && (
        <div className="lyric-seek-bar" style={{ top: previewTop }}>
          {showTime && (
            <span className="lyric-seek-time">
              {formatSeconds(((previewItem.startTime ?? 0) + offsetMs) / 1000)}
            </span>
          )}

          {showPlayButton && (
            <Icon
              aria-label="播放到此行"
              type="play-circle"
              className="lyric-seek-play"
              onClick={seekToPreview}
            />
          )}
        </div>
      )}
    </div>
  );
};
