import { useMemo, useRef } from 'react';

export function useLoadRefs() {
  const loadTokenRef = useRef(0);
  const loadedSongIdRef = useRef<number | null>(null);
  const loadingSongIdRef = useRef<number | null>(null);
  const lastUserSwitchAtRef = useRef(0);
  const lastEndedSwitchAtRef = useRef(0);

  // ref 对象本身引用稳定，集合对象只创建一次，
  // 便于调用方（如 audioId 变化时的重置 effect）以整个集合作为依赖
  return useMemo(
    () => ({
      loadTokenRef,
      loadedSongIdRef,
      loadingSongIdRef,
      lastUserSwitchAtRef,
      lastEndedSwitchAtRef,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
}
