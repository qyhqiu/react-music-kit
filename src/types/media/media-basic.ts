/** 媒体加载错误原因（映射 HTMLMediaElement.error.code） */
export type MediaErrorReason =
  | 'MEDIA_ERR_ABORTED'
  | 'MEDIA_ERR_NETWORK'
  | 'MEDIA_ERR_DECODE'
  | 'MEDIA_ERR_SRC_NOT_SUPPORTED'
  | 'unknown';

/**
 * 错误分类（供业务按类别处理，无需解析具体 code）：
 * - network：网络异常 / 无源（可重试恢复）
 * - source：格式不支持 / 源失效（可换源恢复）
 * - decode：解码失败（不可恢复）
 * - aborted：主动中止（切歌 / 卸载，正常流程）
 * - unknown：未知
 */
export type MediaErrorCategory =
  'network' | 'source' | 'decode' | 'aborted' | 'unknown';

/** 缓冲区间（秒） */
export type BufferedRange = { start: number; end: number };
