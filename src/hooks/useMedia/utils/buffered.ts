import type { BufferedRange } from '../../../types';

export function isBufferedEqual(a: BufferedRange[], b: BufferedRange[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].start !== b[i].start || a[i].end !== b[i].end) return false;
  }
  return true;
}

export function readBuffered(el: HTMLMediaElement): BufferedRange[] {
  const b = el.buffered;
  const ranges: BufferedRange[] = [];
  for (let i = 0; i < b.length; i++) {
    ranges.push({ start: b.start(i), end: b.end(i) });
  }
  return ranges;
}

export function readTimeRanges(ranges: TimeRanges | null | undefined) {
  const result: BufferedRange[] = [];
  if (!ranges) return result;
  for (let i = 0; i < ranges.length; i++) {
    result.push({ start: ranges.start(i), end: ranges.end(i) });
  }
  return result;
}
