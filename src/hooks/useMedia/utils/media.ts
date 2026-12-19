import type { MediaErrorReason } from '../../../types';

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
