import { clamp01, normalizeRate } from './media';
import { applyPreservesPitch } from './pitch';

export type LatestMediaProps = {
  volume: number;
  muted: boolean;
  playbackRate: number;
  preservesPitch: boolean;
};

export function applyLatestProps(
  el: HTMLMediaElement,
  props: LatestMediaProps,
) {
  el.volume = clamp01(props.volume);
  el.muted = props.muted;
  const rate = normalizeRate(props.playbackRate);
  el.defaultPlaybackRate = rate;
  el.playbackRate = rate;
  applyPreservesPitch(el, props.preservesPitch);
}
