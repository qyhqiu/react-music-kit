import { useCallback, useMemo } from 'react';

export interface PlaybackRateOption {
  label?: string;
  value: number;
}

export const DEFAULT_PLAYBACK_RATES: PlaybackRateOption[] = [
  { label: '0.5×', value: 0.5 },
  { label: '0.75×', value: 0.75 },
  { label: '1×', value: 1 },
  { label: '1.25×', value: 1.25 },
  { label: '1.5×', value: 1.5 },
  { label: '2×', value: 2 },
];

const MIN_RATE = 0.25;
const MAX_RATE = 4;

export function normalizePlaybackRates(
  options?: PlaybackRateOption[],
): PlaybackRateOption[] {
  if (!options || options.length === 0) {
    return DEFAULT_PLAYBACK_RATES;
  }

  const seen = new Set<number>();
  const normalized: PlaybackRateOption[] = [];

  for (const item of options) {
    const raw = item?.value;
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[PlaybackRateControl] 忽略非法倍速项:', item);
      }
      continue;
    }

    const value = Math.min(MAX_RATE, Math.max(MIN_RATE, raw));

    if (value !== raw && process.env.NODE_ENV !== 'production') {
      console.warn(
        `[PlaybackRateControl] 倍速 ${raw} 超出范围，已修正为 ${value}`,
      );
    }

    if (seen.has(value)) continue;
    seen.add(value);

    normalized.push({
      value,
      label: item.label || `${value}×`,
    });
  }

  if (normalized.length === 0) return DEFAULT_PLAYBACK_RATES;

  normalized.sort((a, b) => a.value - b.value);
  return normalized;
}

export interface UsePlaybackRateControlOptions {
  playbackRate: number;
  options?: PlaybackRateOption[];
  disabled?: boolean;
  onChange?: (rate: number) => void;
}

export function usePlaybackRateControl({
  playbackRate,
  options,
  disabled = false,
  onChange,
}: UsePlaybackRateControlOptions) {
  const rates = useMemo(() => normalizePlaybackRates(options), [options]);

  const currentRate = useMemo(() => {
    const found = rates.find((item) => item.value === playbackRate);
    return (
      found ??
      rates.find((item) => item.value === 1) ??
      rates[0] ?? {
        label: `${playbackRate}×`,
        value: playbackRate,
      }
    );
  }, [rates, playbackRate]);

  const handleSelect = useCallback(
    (value: number) => {
      if (disabled) return;
      if (value === playbackRate) return;
      onChange?.(value);
    },
    [disabled, playbackRate, onChange],
  );

  return {
    rates,
    currentRate,
    handleSelect,
  };
}
