import { useEffect } from 'react';

type Deps = {
  duration: number;
  playing: boolean;
  isReady: boolean;
  batchUpdate: (p: {
    duration?: number;
    playing?: boolean;
    isReady?: boolean;
  }) => void;
};

/** 低频批量写 physical store（duration/playing/isReady，非持久化） */
export function useBatchStateSync({
  duration,
  playing,
  isReady,
  batchUpdate,
}: Deps) {
  useEffect(() => {
    batchUpdate({ duration, playing, isReady });
  }, [duration, playing, isReady, batchUpdate]);
}
