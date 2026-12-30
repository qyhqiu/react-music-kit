import { useCallback, useEffect, useRef } from 'react';

import BScroll from '@better-scroll/core';

import type { SongItem } from '../../../types';
import { useIsPC } from './useMediaQuery';

type BScrollOptions = NonNullable<ConstructorParameters<typeof BScroll>[1]>;

export interface UsePlaylistScrollOptions {
  /** 弹层是否打开 / 组件是否挂载滚动区 */
  isOpen: boolean;
  /** 当前播放歌曲 ID */
  currentSongId: SongItem['id'] | null | undefined;
  /** 列表长度，用于增删后 refresh */
  listLength: number;
  /** 平台差异配置：PC 可传 mouseWheel/scrollbar，Mobile 传触摸相关 */
  bscrollOptions?: BScrollOptions;
  /** 弹窗打开后初始化 BScroll 的延迟，默认 50ms */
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
  const isPC = useIsPC();

  const isPCRef = useRef(isPC);
  isPCRef.current = isPC;

  const bsRef = useRef<BScroll | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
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
        const pc = isPCRef.current;

        // 只合并 core 层通用默认值，插件字段完全由 bscrollOptions 传入
        const deviceDefaults: BScrollOptions = {
          /** 当设置为 true 的时候，可以开启纵向滚动 */
          scrollY: true,
          /**
           *  1. probeType 为 0，在任何时候都不派发 scroll 事件，
           *  2. probeType 为 1，仅仅当手指按在滚动区域上，每隔 momentumLimitTime 毫秒派发一次 scroll 事件，
           *  3. probeType 为 2，仅仅当手指按在滚动区域上，一直派发 scroll 事件，
           *  4. probeType 为 3，任何时候都派发 scroll 事件，包括调用 scrollTo 或者触发 momentum 滚动动画
           */
          probeType: 3,
          /** BetterScroll 默认会阻止浏览器的原生 click 事件。当设置为 true，BetterScroll 会派发一个 click 事件 */
          click: true,
          /** 当滚动超过边缘的时候会有一小段回弹动画。设置为 true 则开启动画 */
          bounce: !pc,
        };

        const mergedOptions: BScrollOptions = {
          ...deviceDefaults,
          ...bscrollOptionsRef.current,
        };

        bsRef.current = new BScroll(listRef.current, mergedOptions);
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
