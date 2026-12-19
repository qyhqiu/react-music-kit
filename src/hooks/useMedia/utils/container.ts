import type { RefObject } from 'react';

/**
 * 解析容器参数（HTMLElement 或 RefObject）。
 * 必须在 effect 运行期调用：ref 的 attach 不触发 re-render，
 * 渲染期读 ref.current 会拿到旧值。
 */
export function resolveContainer(
  container?: HTMLElement | null | RefObject<HTMLElement | null>,
): HTMLElement | null {
  if (!container) return null;
  if (container instanceof HTMLElement) return container;
  if ('current' in container) return container.current ?? null;
  return null;
}
