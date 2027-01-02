import type { LyricLine } from 'lyric-kit';
import type { CSSProperties } from 'react';

import type {
  BScrollOptions,
  ManualScrollConfig,
} from '../../../shared/_internal/hooks/useLyricScroll';

export interface LyricProps {
  /** 歌词原文：LRC / Enhanced LRC / YRC / KRC / QRC / 纯文本 均可，由 parseLyric 嗅探 */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /** 行内样式，可传 CSS 变量做尺寸微调 */
  style?: CSSProperties;
  /** 从第几行（0-based）开始解除顶部锁定、允许跟随滚动，默认 0 */
  scrollStartLine?: number;
  /** 对齐方式：true 居中（默认）/ false 贴顶 / 数字相对中心偏移 */
  offsetY?: boolean | number;
  /** 歌词整体时间偏移校准（毫秒），±100ms 步进 */
  offsetMs?: number;
  /** 手动滚动定位条配置，默认关闭 */
  manualScroll?: boolean | ManualScrollConfig;
  /** 点击定位条播放按钮 seek 回调（音频时间，毫秒，已含 offsetMs 校准） */
  onSeek?: (timeMs: number) => void;
  /** BScroll 配置覆盖 */
  bscrollOptions?: BScrollOptions;
}

/** ScrollLyric 内部 props */
export interface ScrollLyricProps extends Omit<LyricProps, 'lyric'> {
  list: LyricLine[];
  /**
   * 是否走逐字渲染。
   * 由 Lyric 用 lyric-kit 的 hasWordTiming(list) 计算（或逐行 boolean[]）。
   */
  wordTiming: boolean;
}
