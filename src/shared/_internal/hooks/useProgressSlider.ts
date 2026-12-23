import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseProgressSliderOptions {
  currentTime: number;
  duration: number;
  seeking: boolean;
  canSeek: boolean;
  onSeek: (seconds: number) => void;
}

export function useProgressSlider({
  currentTime,
  duration,
  seeking,
  canSeek,
  onSeek,
}: UseProgressSliderOptions) {
  const [previewTime, setPreviewTime] = useState<number | null>(null);
  const isDraggingRef = useRef(false);

  const availableDuration = duration;
  const canDrag = canSeek && availableDuration > 0;
  const showTime = previewTime ?? currentTime;

  const progress = availableDuration
    ? Math.min(100, Math.max(0, (showTime / availableDuration) * 100))
    : 0;

  useEffect(() => {
    if (!seeking && isDraggingRef.current) {
      isDraggingRef.current = false;
      setPreviewTime(null);
    }
  }, [seeking]);

  const handleChange = useCallback(
    (value: number | [number, number]) => {
      if (!canDrag) return;
      isDraggingRef.current = true;
      if (typeof value === 'number') {
        setPreviewTime((value / 100) * availableDuration);
      }
    },
    [canDrag, availableDuration],
  );

  const handleChangeComplete = useCallback(
    (value: number | [number, number]) => {
      if (!canDrag) return;
      if (typeof value === 'number') {
        const targetTime = (value / 100) * availableDuration;
        if (Math.abs(targetTime - currentTime) < 0.01) {
          isDraggingRef.current = false;
          setPreviewTime(null);
          return;
        }

        onSeek(targetTime);
      }
    },
    [canDrag, availableDuration, currentTime, onSeek],
  );

  return { progress, handleChange, handleChangeComplete };
}
