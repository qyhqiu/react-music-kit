import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * SSR 兼容的 layout effect。
 * - 浏览器端：使用 useLayoutEffect（同步执行，避免视觉闪烁）
 * - SSR 端：退化为 useEffect，消除 React 的 SSR 警告
 */
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * 稳定回调：返回一个引用永久稳定的函数，但内部总是指向最新实现。
 * 用于把不稳定依赖从 effect 依赖数组里彻底摘除（如 MediaSession handler）。
 *
 * 说明：此处刻意不传依赖数组 —— 语义是"每次 render 后同步最新 handler 到 ref"，
 * 这是官方推荐的 useEvent polyfill 写法；赋值本身极廉价，不会引发性能问题。
 */
export function useEvent<T extends (...args: any[]) => any>(handler: T): T {
  const ref = useRef(handler);

  useIsomorphicLayoutEffect(() => {
    ref.current = handler;
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(((...args: any[]) => ref.current(...args)) as T, []);
}
