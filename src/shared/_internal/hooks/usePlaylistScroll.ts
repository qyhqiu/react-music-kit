import { useCallback, useEffect, useRef } from 'react';

import BScroll from '@better-scroll/core';

import type { SongItem } from '../../../types';

type BScrollOptions = ConstructorParameters<typeof BScroll>[1];

export interface UsePlaylistScrollOptions {
  /** 弹层是否打开 / 组件是否挂载滚动区 */
  isOpen: boolean;
  /** 当前播放歌曲 ID */
  currentSongId: SongItem['id'] | null | undefined;
  /** 列表长度，用于增删后 refresh */
  listLength: number;
  /** 平台差异配置：PC 可传 mouseWheel/scrollbar，Mobile 传触摸相关 */
  bscrollOptions?: BScrollOptions;
  /** 弹窗打开后初始化 BScroll 的延迟，默认 50ms，给弹窗动画留时间 */
  initDelay?: number;
  /** 当前歌曲变化后滚动定位延迟，默认 100ms */
  scrollDelay?: number;
}

export function usePlaylistScroll({
  isOpen,
  currentSongId,
  listLength,
  bscrollOptions,
  initDelay = 50,
  scrollDelay = 100,
}: UsePlaylistScrollOptions) {
  const bsRef = useRef<BScroll | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const roRef = useRef<ResizeObserver | null>(null);

  const currentSongIdRef = useRef(currentSongId);
  currentSongIdRef.current = currentSongId;

  const bscrollOptionsRef = useRef(bscrollOptions);
  bscrollOptionsRef.current = bscrollOptions;

  const scrollToCurrent = useCallback((id?: SongItem['id'] | null) => {
    const bs = bsRef.current;
    const targetId = id ?? currentSongIdRef.current;
    if (!bs || targetId == null) return;

    // 内容没有超出容器，不需要滚动
    if (bs.maxScrollY >= 0) return;

    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(String(targetId))
        : String(targetId);

    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-song-id="${escaped}"]`,
    );
    if (!el) return;

    bs.scrollToElement(el, 300, 0, 0);
  }, []);

  const refresh = useCallback(() => {
    bsRef.current?.refresh();
  }, []);

  // 初始化与销毁：只依赖 isOpen
  useEffect(() => {
    if (!isOpen || !listRef.current) return;

    const initBS = () => {
      if (!listRef.current) return;

      if (!bsRef.current) {
        bsRef.current = new BScroll(listRef.current, {
          scrollY: true,
          click: true,
          probeType: 1,
          bounce: false,
          ...bscrollOptionsRef.current,
        });
      }

      bsRef.current.refresh();
      scrollToCurrent(currentSongIdRef.current);
    };

    // 首次打开，用 setTimeout 给弹窗动画留一点点时间
    const timer = setTimeout(initBS, initDelay);

    if (typeof ResizeObserver !== 'undefined' && listRef.current) {
      roRef.current = new ResizeObserver(() => {
        bsRef.current?.refresh();
      });
      roRef.current.observe(listRef.current);
    }

    return () => {
      clearTimeout(timer);
      roRef.current?.disconnect();
      roRef.current = null;
      bsRef.current?.destroy();
      bsRef.current = null;
    };
  }, [isOpen, initDelay, scrollToCurrent]);

  // 列表长度变化：增删后 refresh，必要时复位到顶部
  useEffect(() => {
    if (!isOpen || !bsRef.current) return;

    const timer = setTimeout(() => {
      const bs = bsRef.current;
      if (!bs) return;

      bs.refresh();

      // 删除后内容不够滚了，强制复位到顶部
      if (bs.maxScrollY >= 0 && bs.y !== 0) {
        bs.scrollTo(0, 0, 0);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isOpen, listLength]);

  // 当前歌曲变化：延迟滚动到当前歌曲
  useEffect(() => {
    if (!isOpen || !bsRef.current) return;

    const timer = setTimeout(() => {
      scrollToCurrent(currentSongId);
    }, scrollDelay);

    return () => clearTimeout(timer);
  }, [currentSongId, isOpen, scrollDelay, scrollToCurrent]);

  return {
    listRef,
    bsRef,
    scrollToCurrent,
    refresh,
  };
}
