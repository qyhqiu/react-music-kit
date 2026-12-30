import type { MediaErrorCategory, MediaErrorReason } from '../../../types';

/** 错误分类结果 */
export interface MediaErrorClassification {
  category: MediaErrorCategory;
  /** 是否可通过重试 / 换源恢复（网络类 / 源失效类） */
  recoverable: boolean;
}

/** 错误码 → 分类 + 可恢复性（业务按 category 分支，无需解析具体 code） */
export function classifyMediaError(
  code: MediaErrorReason,
): MediaErrorClassification {
  switch (code) {
    case 'MEDIA_ERR_NETWORK':
      return { category: 'network', recoverable: true };
    case 'MEDIA_ERR_SRC_NOT_SUPPORTED':
      return { category: 'source', recoverable: true };
    case 'MEDIA_ERR_DECODE':
      return { category: 'decode', recoverable: false };
    case 'MEDIA_ERR_ABORTED':
      return { category: 'aborted', recoverable: false };
    default:
      return { category: 'unknown', recoverable: false };
  }
}

export function clamp01(v: number) {
  if (Number.isNaN(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

export function normalizeRate(v: number) {
  if (!Number.isFinite(v) || v <= 0) return 1;
  return Math.min(4, Math.max(0.25, v));
}

export function mapMediaError(el: HTMLMediaElement): MediaErrorReason {
  switch (el.error?.code) {
    case 1:
      return 'MEDIA_ERR_ABORTED';
    case 2:
      return 'MEDIA_ERR_NETWORK';
    case 3:
      return 'MEDIA_ERR_DECODE';
    case 4:
      if (el.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        return 'MEDIA_ERR_NETWORK';
      }
      return 'MEDIA_ERR_SRC_NOT_SUPPORTED';
    default:
      return 'unknown';
  }
}
