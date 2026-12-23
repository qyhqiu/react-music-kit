import { useEffect, useRef, useState } from 'react';

export function useVolumeControl({
  volume,
  muted,
  onChange,
}: {
  volume: number;
  muted: boolean;
  onChange: (v: number) => void;
}) {
  const [innerVolume, setInnerVolume] = useState(volume);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!isDraggingRef.current) {
      setInnerVolume(muted ? 0 : volume);
    }
  }, [volume, muted]);

  const handleChange = (value: number) => {
    isDraggingRef.current = true;
    setInnerVolume(value);
  };

  const handleAfterChange = (value: number) => {
    isDraggingRef.current = false;
    onChange(value);
  };

  return { innerVolume, handleChange, handleAfterChange };
}
