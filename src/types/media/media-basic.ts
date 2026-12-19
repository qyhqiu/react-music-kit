/** 媒体加载错误原因（映射 HTMLMediaElement.error.code） */
export type MediaErrorReason =
  | 'MEDIA_ERR_ABORTED'
  | 'MEDIA_ERR_NETWORK'
  | 'MEDIA_ERR_DECODE'
  | 'MEDIA_ERR_SRC_NOT_SUPPORTED'
  | 'unknown';

/** 缓冲区间（秒） */
export type BufferedRange = { start: number; end: number };
