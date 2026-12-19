import type { MediaErrorReason } from '../../types';

export const ERROR_MESSAGES: Record<MediaErrorReason, string> = {
  MEDIA_ERR_ABORTED: '播放已中止',
  MEDIA_ERR_NETWORK: '网络异常，音频加载失败',
  MEDIA_ERR_DECODE: '音频解码失败，文件可能已损坏',
  MEDIA_ERR_SRC_NOT_SUPPORTED: '音频格式不受支持',
  unknown: '音频加载失败，请稍后重试',
};

/** 切歌时预期 abort 的忽略窗口（ms） */
export const EXPECT_ABORT_MS = 300;
/** 销毁时清理源的 abort 忽略窗口（ms） */
export const DESTROY_ABORT_MS = 500;
/** 首次挂载自动播放兜底超时（ms） */
export const FIRST_AUTOPLAY_FALLBACK_MS = 300;
/** 切歌 canplay 兜底超时（ms） */
export const SWITCH_CANPLAY_FALLBACK_MS = 1000;
/** 切歌后倍速纠偏轮询间隔（ms） */
export const RATE_ENFORCE_INTERVAL_MS = 100;
/** 切歌后倍速纠偏轮询次数 */
export const RATE_ENFORCE_TRIES = 10;
/** 倍速纠偏容差 */
export const RATE_EPSILON = 0.001;
/** 判定「纯直播（无 DVR）」的 seekable 最小跨度阈值（秒） */
export const LIVE_SEEKABLE_MIN_SPAN_S = 0.5;

/** 切歌后需要在各阶段校正倍速的事件 */
export const RATE_ENFORCE_EVENTS = [
  'loadstart',
  'loadedmetadata',
  'loadeddata',
  'canplay',
  'canplaythrough',
  'playing',
] as const;
