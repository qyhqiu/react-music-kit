import { useCallback, useSyncExternalStore } from 'react';

/** 移动端布局断点 */
export const MOBILE_BREAKPOINT = 768;

/** 具备真正悬停能力的精细指针（PC 鼠标/触控板） */
export const HOVER_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/** 粗指针（手机/平板触摸） */
export const COARSE_POINTER_QUERY = '(pointer: coarse)';

const mediaQueryCache = new Map<string, MediaQueryList>();

function getMediaQueryList(query: string): MediaQueryList | null {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }

  let mql = mediaQueryCache.get(query);
  if (!mql) {
    mql = window.matchMedia(query);
    mediaQueryCache.set(query, mql);
  }
  return mql;
}

export function useMediaQuery(query: string, serverFallback = false): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = getMediaQueryList(query);
      if (!mql) return () => {};

      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onStoreChange);
        return () => mql.removeEventListener('change', onStoreChange);
      }

      const legacy = mql as MediaQueryList & {
        addListener?: (cb: () => void) => void;
        removeListener?: (cb: () => void) => void;
      };
      legacy.addListener?.(onStoreChange);
      return () => legacy.removeListener?.(onStoreChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => {
    const mql = getMediaQueryList(query);
    return mql ? mql.matches : serverFallback;
  }, [query, serverFallback]);

  const getServerSnapshot = useCallback(() => serverFallback, [serverFallback]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** 是否移动端布局（宽度 <= 断点） */
export function useIsMobile(breakpoint = MOBILE_BREAKPOINT): boolean {
  return useMediaQuery(`(max-width: ${breakpoint}px)`, false);
}

/** 是否 PC 布局（宽度 > 断点） */
export function useIsPC(breakpoint = MOBILE_BREAKPOINT): boolean {
  return !useIsMobile(breakpoint);
}

/** 是否具备鼠标悬停 / 精细指针能力 */
export function useCanHover(): boolean {
  return useMediaQuery(HOVER_POINTER_QUERY, true);
}

/** 是否为触摸 / 粗指针设备 */
export function useIsCoarsePointer(): boolean {
  return useMediaQuery(COARSE_POINTER_QUERY, false);
}

/** 是否启用 BetterScroll mouseWheel：PC 布局且具备精细指针 */
export function useEnableMouseWheel(breakpoint = MOBILE_BREAKPOINT): boolean {
  const isPC = useIsPC(breakpoint);
  const canHover = useCanHover();
  return isPC && canHover;
}
