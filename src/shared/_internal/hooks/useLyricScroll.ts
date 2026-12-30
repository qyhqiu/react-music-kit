import { useCallback, useEffect, useRef, useState } from 'react';

import BScroll from '@better-scroll/core';
import type {} from '@better-scroll/mouse-wheel';
import { findLyricIndex, type LyricLine } from 'lyric-kit';

import { useEnableMouseWheel, useIsPC } from './useMediaQuery';

// 用户停止手动滚动多久后恢复自动滚动（毫秒）
const RESUME_DELAY = 2000;
// 手动滚动停止后定位条消失延迟（毫秒）
const PREVIEW_HIDE_DELAY = 2000;
// 自动滚动动画时长（ms）
const PROGRAM_SCROLL_DURATION = 300;
// 兜底清除 programScrolling 的余量（ms）
const PROGRAM_SCROLL_BUFFER = 100;
// 判定为 seek（时间倒退或大跨度跳变）的阈值（ms）
const SEEK_JUMP_THRESHOLD = 1500;
// 时间倒退容忍（ms）：小于该值的微倒退不视为 seek
const SEEK_BACKWARD_TOLERANCE = 200;

export type BScrollOptions = NonNullable<
  ConstructorParameters<typeof BScroll>[1]
>;

export interface LyricLineBase {
  /** 该行开始时间（毫秒） */
  startTime: number;
}

/** 手动滚动定位条配置 */
export interface ManualScrollConfig {
  /** 是否启用，默认 true */
  enabled?: boolean;
  /** 左侧是否显示时间，默认 true */
  showTime?: boolean;
  /** 右侧是否显示播放按钮，默认 true */
  showPlayButton?: boolean;
}

export interface UseLyricScrollOptions {
  /** 歌词行列表 */
  lines: LyricLine[];
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /**
   * 从第几行（0-based）开始解除“顶部锁定”、允许跟随滚动，默认 0。
   * 只控制“从哪行开始允许跟随”，不决定落点：
   * - 与 offsetY:false 搭配：到该行起当前行立刻贴顶高亮
   * - 与 offsetY:true（居中）搭配：该行之前保持顶部无空档；
   *   到达容器中线后才开始真正滚动并始终居中
   */
  scrollStartLine?: number;
  /**
   * 对齐方式：
   * - true（默认）：居中（到中线才滚并居中）
   * - false：贴顶（到 scrollStartLine 立刻贴顶）
   * - 数字：居中后再相对中心偏移像素（负值向上）
   */
  offsetY?: boolean | number;
  /**
   * 歌词整体时间偏移校准（毫秒），±100ms 步进。
   * 显示时间 = startTime + offsetMs；
   * 查找当前行 = currentTimeMs - offsetMs；
   * seek 到该行 = startTime + offsetMs。
   */
  offsetMs?: number;
  /**
   * 手动滚动定位条；true/配置对象开启，false 关闭。默认关闭。
   *
   * 关闭时：
   * - 不使用 ::before / ::after 占位（inset = 0）
   * - 播放过程中不会主动把顶部占位滚出（因为本就没有占位）
   * - 初始从容器顶部开始，当前行到达中线后才开始滚动并居中
   */
  manualScroll?: boolean | ManualScrollConfig;
  /** 点击定位条播放按钮 seek 回调（音频时间，**秒**，已含 offsetMs 校准；可直接对接 usePlayerActions 的 onSeek） */
  onSeek?: (timeSeconds: number) => void;
  /**
   * BScroll 配置覆盖。
   * 注意：hook 依赖 probeType >= 3 的实时 scroll 事件做手动滚动预览与
   * 编程滚动判定；若覆盖 probeType 低于 3 将被保底回 3。
   */
  bscrollOptions?: BScrollOptions;
}

export function useLyricScroll({
  lines,
  currentTimeMs,
  scrollStartLine = 0,
  offsetY = true,
  offsetMs = 0,
  manualScroll = false,
  onSeek,
  bscrollOptions,
}: UseLyricScrollOptions) {
  const isPC = useIsPC();
  const enableMouseWheel = useEnableMouseWheel();

  const isPCRef = useRef(isPC);
  isPCRef.current = isPC;
  const enableMouseWheelRef = useRef(enableMouseWheel);
  enableMouseWheelRef.current = enableMouseWheel;

  const manualEnabled =
    manualScroll === true ||
    (typeof manualScroll === 'object' && manualScroll.enabled !== false);
  const manualConfig: ManualScrollConfig =
    typeof manualScroll === 'object' ? manualScroll : {};
  const showTime = manualConfig.showTime ?? true;
  const showPlayButton = manualConfig.showPlayButton ?? true;

  // -1 表示当前时间尚未到达第一行
  const [currentLineNum, setCurrentLineNum] = useState(-1);
  // 手动滚动预览：行号 + 操作条 top（固定在中线）
  const [preview, setPreview] = useState<{
    lineNum: number;
    top: number;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lyricLineRef = useRef<HTMLDivElement>(null);
  const bsRef = useRef<BScroll | null>(null);

  const scrollStateRef = useRef({
    lineNum: -1,
    userScrolling: false,
    programScrolling: false,
    disposed: false,
    resumeTimer: null as number | null,
    programScrollTimer: null as number | null,
    previewHideTimer: null as number | null,
  });

  /**
   * 布局缓存：避免高频（每帧）读取 DOM。
   * - inset：::before 占位高度（getComputedStyle 结果）
   * - tops / centers：每行相对内容坐标的 top / 中心（含 ::before 占位）
   * 仅在 init / refresh / resize 时由 measureMetrics 重建。
   */
  const metricsRef = useRef({
    inset: null as number | null,
    tops: [] as number[],
    centers: [] as number[],
  });

  const linesRef = useRef(lines);
  linesRef.current = lines;
  const currentTimeMsRef = useRef(currentTimeMs);
  currentTimeMsRef.current = currentTimeMs;
  const offsetMsRef = useRef(offsetMs);
  offsetMsRef.current = offsetMs;
  const offsetYRef = useRef(offsetY);
  offsetYRef.current = offsetY;
  const safeScrollStartLineRef = useRef(Math.max(0, scrollStartLine));
  safeScrollStartLineRef.current = Math.max(0, scrollStartLine);
  const manualEnabledRef = useRef(manualEnabled);
  manualEnabledRef.current = manualEnabled;
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;
  const previewRef = useRef(preview);
  previewRef.current = preview;

  const bscrollOptionsRef = useRef(bscrollOptions);
  bscrollOptionsRef.current = bscrollOptions;

  const safeScrollStartLine = Math.max(0, scrollStartLine);

  const clearPreviewHideTimer = useCallback(() => {
    const st = scrollStateRef.current;
    if (st.previewHideTimer) {
      clearTimeout(st.previewHideTimer);
      st.previewHideTimer = null;
    }
  }, []);

  const hidePreview = useCallback(() => {
    clearPreviewHideTimer();
    if (previewRef.current) {
      previewRef.current = null;
      setPreview(null);
    }
  }, [clearPreviewHideTimer]);

  const schedulePreviewHide = useCallback(() => {
    const st = scrollStateRef.current;
    if (st.previewHideTimer) {
      clearTimeout(st.previewHideTimer);
    }
    st.previewHideTimer = window.setTimeout(() => {
      st.previewHideTimer = null;
      if (previewRef.current) {
        previewRef.current = null;
        setPreview(null);
      }
    }, PREVIEW_HIDE_DELAY);
  }, []);

  /**
   * 读取 ::before 占位高度（带缓存，仅 measureMetrics 后失效）。
   * 未开启 manualScroll 时直接返回 0：不启用 contentInset 占位模型。
   */
  const getInset = useCallback((wrapperEl: HTMLElement): number => {
    if (!manualEnabledRef.current) return 0;

    const cached = metricsRef.current.inset;
    if (cached !== null) return cached;

    let v = 0;
    const contentEl = lyricLineRef.current?.parentElement;
    if (contentEl) {
      const beforeHeight = parseFloat(
        getComputedStyle(contentEl, '::before').height,
      );
      if (Number.isFinite(beforeHeight) && beforeHeight > 0) {
        v = beforeHeight;
      }
    }
    if (!v) {
      const firstLine = lyricLineRef.current?.children[0] as
        HTMLElement | undefined;
      const lineHeight = firstLine?.offsetHeight || 24;
      v = Math.max(0, (wrapperEl.clientHeight - lineHeight) / 2);
    }
    metricsRef.current.inset = v;
    return v;
  }, []);

  /** 重建布局缓存（init / refresh / resize / manualScroll 切换时调用） */
  const measureMetrics = useCallback(
    (wrapperEl: HTMLElement) => {
      const m = metricsRef.current;
      m.inset = null; // 强制重算 ::before
      getInset(wrapperEl);

      const children = lyricLineRef.current?.children;
      const tops: number[] = [];
      const centers: number[] = [];

      if (children && children.length) {
        const bsY = bsRef.current?.y ?? 0;
        const wrapperRect = wrapperEl.getBoundingClientRect();
        for (let i = 0; i < children.length; i++) {
          const el = children[i] as HTMLElement;
          const r = el.getBoundingClientRect();
          const top = r.top - wrapperRect.top - bsY;
          tops.push(top);
          centers.push(top + r.height / 2);
        }
      }

      m.tops = tops;
      m.centers = centers;
    },
    [getInset],
  );

  /**
   * 顶部允许的最小露出位置（滚动 y 的上限）：
   * - 未开启 manualScroll：固定 0（不滚出顶部占位，本就没有占位）
   * - 开启 + 长内容（maxScrollY <= -inset）：上限 -inset（隐藏 ::before，初始无空档）
   * - 开启 + 短内容（maxScrollY > -inset）：上限 0（保持首行居中）
   */
  const getTopLimitY = useCallback(
    (bs: BScroll, wrapperEl: HTMLElement) => {
      if (!manualEnabledRef.current) return 0;

      const inset = getInset(wrapperEl);
      const bottomLimit = bs.maxScrollY ?? 0;
      return bottomLimit > -inset ? 0 : -inset;
    },
    [getInset],
  );

  /** 钳制滚动 y：上限 getTopLimitY，下限 bs.maxScrollY */
  const clampScrollY = useCallback(
    (rawY: number, bs: BScroll, wrapperEl: HTMLElement) => {
      const bottomLimit = bs.maxScrollY ?? 0;
      const topLimit = getTopLimitY(bs, wrapperEl);
      return Math.max(bottomLimit, Math.min(topLimit, rawY));
    },
    [getTopLimitY],
  );

  const setProgramScrolling = useCallback((duration: number) => {
    const st = scrollStateRef.current;
    st.programScrolling = true;
    if (st.programScrollTimer) {
      clearTimeout(st.programScrollTimer);
      st.programScrollTimer = null;
    }
    st.programScrollTimer = window.setTimeout(() => {
      st.programScrollTimer = null;
      st.programScrolling = false;
    }, duration + PROGRAM_SCROLL_BUFFER);
  }, []);

  /**
   * 计算目标 y（基于缓存的内容坐标，缓存缺失时 fallback 到 rect 还原）：
   * - offsetY=false：贴顶 → -elTop
   * - offsetY=true/数字：居中(+偏移) → -(elCenter - wrapperH/2 + offset)
   */
  const computeTargetY = useCallback(
    (lineNum: number, wrapperEl: HTMLElement): number => {
      const m = metricsRef.current;
      let elTop: number;
      let elCenter: number;

      if (lineNum < m.centers.length) {
        elTop = m.tops[lineNum];
        elCenter = m.centers[lineNum];
      } else {
        const el = lyricLineRef.current?.children[lineNum] as
          HTMLElement | undefined;
        if (!el) return 0;
        const bsY = bsRef.current?.y ?? 0;
        const wrapperRect = wrapperEl.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        elTop = r.top - wrapperRect.top - bsY;
        elCenter = elTop + r.height / 2;
      }

      const wrapperH = wrapperEl.clientHeight;
      const oy = offsetYRef.current;

      if (oy === false) {
        return -elTop;
      }
      const centerOffset = typeof oy === 'number' ? oy : 0;
      return -(elCenter - wrapperH / 2 + centerOffset);
    },
    [],
  );

  /**
   * 滚动到无空档顶部：
   * - 开启 manualScroll：长内容滚到 -inset 隐藏 ::before；短内容保持 0
   * - 关闭 manualScroll：滚到 0（没有占位，0 即顶部，不滚出任何占位）
   */
  const scrollToTop = useCallback(
    (animate = false) => {
      const bs = bsRef.current;
      const wrapper = scrollRef.current;
      if (!bs || !wrapper) return;

      const topLimit = getTopLimitY(bs, wrapper);
      const targetY = clampScrollY(topLimit, bs, wrapper);
      const currentY = bs.y || 0;

      if (Math.abs(currentY - targetY) < 1) return;

      const duration = animate ? PROGRAM_SCROLL_DURATION : 0;
      setProgramScrolling(duration);
      bs.scrollTo(0, targetY, duration);
    },
    [getTopLimitY, clampScrollY, setProgramScrolling],
  );
  const scrollToTopRef = useRef(scrollToTop);
  scrollToTopRef.current = scrollToTop;

  /**
   * 滚动到指定行：
   * - lineNum < scrollStartLine：只回顶部（开启 manual 滚到 -inset；关闭滚到 0）
   * - lineNum >= scrollStartLine：按 offsetY 计算落点并钳制
   *   （offsetY=true 早期行被钳在顶部，到中线后才真正滚动居中；
   *    offsetY=false 到起始行立刻贴顶）
   */
  const scrollToLine = useCallback(
    (lineNum: number, animate: boolean) => {
      const bs = bsRef.current;
      const wrapper = scrollRef.current;
      if (!bs || !wrapper) return;

      // 尚未到起始行（或负行）：不居中，回到顶部（不露出占位）
      if (lineNum < 0 || lineNum < safeScrollStartLineRef.current) {
        scrollToTop(animate);
        return;
      }

      const children = lyricLineRef.current?.children;
      if (!children || lineNum >= children.length) return;

      const currentY = bs.y || 0;
      const rawTargetY = computeTargetY(lineNum, wrapper);
      const targetY = clampScrollY(rawTargetY, bs, wrapper);

      if (Math.abs(currentY - targetY) < 1) return;

      const duration = animate ? PROGRAM_SCROLL_DURATION : 0;
      setProgramScrolling(duration);
      bs.scrollTo(0, targetY, duration);
    },
    [computeTargetY, clampScrollY, setProgramScrolling, scrollToTop],
  );
  const scrollToLineRef = useRef(scrollToLine);
  scrollToLineRef.current = scrollToLine;

  // 用户停止手动操作 RESUME_DELAY 后恢复自动滚动并滚回当前行/顶部
  const scheduleResume = useCallback(() => {
    const st = scrollStateRef.current;
    if (st.resumeTimer) clearTimeout(st.resumeTimer);
    st.resumeTimer = window.setTimeout(() => {
      st.resumeTimer = null;
      st.userScrolling = false;

      if (st.previewHideTimer) {
        clearTimeout(st.previewHideTimer);
        st.previewHideTimer = null;
      }
      if (previewRef.current) {
        previewRef.current = null;
        setPreview(null);
      }

      // 即使 lineNum < scrollStartLine 也会走 scrollToTop(true)
      // 开启 manual 时消除顶部空白；关闭时回到 0
      scrollToLineRef.current(st.lineNum, true);
    }, RESUME_DELAY);
  }, []);
  const scheduleResumeRef = useRef(scheduleResume);
  scheduleResumeRef.current = scheduleResume;

  /**
   * 手动滚动时找离容器垂直中心最近的行。
   * 使用 measureMetrics 缓存的 centers（内容坐标）+ bs.y 算术二分，
   * 不做逐行 getBoundingClientRect。
   */
  const findCenterLine = useCallback(
    (wrapperEl: HTMLElement, bs: BScroll): number => {
      const centers = metricsRef.current.centers;
      if (!centers.length) return -1;

      const viewportCenter = -(bs.y || 0) + wrapperEl.clientHeight / 2;

      // 二分：找第一个 >= viewportCenter 的索引
      let lo = 0;
      let hi = centers.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (centers[mid] < viewportCenter) lo = mid + 1;
        else hi = mid;
      }
      let idx = lo;
      if (
        idx > 0 &&
        Math.abs(centers[idx - 1] - viewportCenter) <=
          Math.abs(centers[idx] - viewportCenter)
      ) {
        idx -= 1;
      }
      return idx;
    },
    [],
  );

  // 切歌 / lines 变化：重置状态
  useEffect(() => {
    const st = scrollStateRef.current;
    setCurrentLineNum(-1);
    st.lineNum = -1;
    st.userScrolling = false;
    st.programScrolling = false;

    if (st.resumeTimer) {
      clearTimeout(st.resumeTimer);
      st.resumeTimer = null;
    }
    if (st.programScrollTimer) {
      clearTimeout(st.programScrollTimer);
      st.programScrollTimer = null;
    }

    hidePreview();

    // DOM 已随 lines 更新：重建缓存后回顶部（manual 开启 -inset；关闭 0）
    const wrapper = scrollRef.current;
    if (wrapper && bsRef.current) {
      measureMetrics(wrapper);
      scrollToTopRef.current(false);
    }
  }, [lines, hidePreview, measureMetrics]);

  // 歌词渲染后初始化或刷新 BScroll
  // 依赖 manualEnabled：切换开关时伪元素占位变化，需 refresh + 重建缓存 + 重新定位
  useEffect(() => {
    if (!lines.length) return;

    const el = scrollRef.current;
    if (!el) return;

    const st = scrollStateRef.current;
    let cancelled = false;
    let ro: ResizeObserver | null = null;

    const raf = requestAnimationFrame(() => {
      if (cancelled) return;

      const currentLine = findLyricIndex(
        linesRef.current,
        currentTimeMsRef.current - offsetMsRef.current,
      );

      // 已有实例：DOM 内容变化 → refresh + 重建缓存后重新定位
      if (bsRef.current) {
        bsRef.current.refresh();
        measureMetrics(el);

        if (currentLine >= 0) {
          st.lineNum = currentLine;
          setCurrentLineNum(currentLine);
        }

        if (currentLine >= 0 && currentLine >= safeScrollStartLineRef.current) {
          scrollToLineRef.current(currentLine, false);
        } else {
          scrollToTopRef.current(false);
        }
        return;
      }

      const pc = isPCRef.current;
      const wheel = enableMouseWheelRef.current;

      const deviceDefaults: BScrollOptions = {
        probeType: 3,
        click: true,
        bounce: !pc,
      };
      if (wheel) {
        deviceDefaults.mouseWheel = {};
      }

      // 调用方显式配置优先，但过滤 undefined
      const mergedOptions: BScrollOptions = { ...deviceDefaults };
      const custom = bscrollOptionsRef.current;
      if (custom) {
        for (const key of Object.keys(custom) as (keyof BScrollOptions)[]) {
          const v = custom[key];
          if (v !== undefined) {
            (mergedOptions as Record<string, unknown>)[key as string] = v;
          }
        }
      }

      if ((mergedOptions.probeType ?? 0) < 3) {
        mergedOptions.probeType = 3;
      }

      const bs = new BScroll(el, mergedOptions);
      bsRef.current = bs;
      st.disposed = false;
      st.programScrolling = false;

      measureMetrics(el);

      const onUserInteract = () => {
        st.programScrolling = false;
        if (st.programScrollTimer) {
          clearTimeout(st.programScrollTimer);
          st.programScrollTimer = null;
        }
      };
      bs.on('beforeScrollStart', onUserInteract);
      if (mergedOptions.mouseWheel) {
        bs.on('mousewheelStart', onUserInteract);
      }

      bs.on('scroll', () => {
        // destroy 后防御（BScroll 会移除监听，双保险）
        if (st.disposed) return;
        if (st.programScrolling) return;

        st.userScrolling = true;
        if (st.resumeTimer) {
          clearTimeout(st.resumeTimer);
          st.resumeTimer = null;
        }
        // 滚动期间只清隐藏计时（不每帧重建 timer）；
        // 2s 隐藏由 scrollEnd 统一安排
        clearPreviewHideTimer();

        // 仅开启 manualScroll 时才显示预览定位条
        if (manualEnabledRef.current) {
          const wrapperEl = scrollRef.current;
          if (wrapperEl) {
            const centerIdx = findCenterLine(wrapperEl, bs);
            if (centerIdx >= 0) {
              // 定位条固定在容器中线，仅行号变化时才 setState
              const top = wrapperEl.clientHeight / 2;
              const prev = previewRef.current;
              if (!prev || prev.lineNum !== centerIdx) {
                const nextPreview = { lineNum: centerIdx, top };
                previewRef.current = nextPreview;
                setPreview(nextPreview);
              }
            }
          }
        }
      });

      bs.on('scrollEnd', () => {
        if (st.disposed) return;
        if (st.programScrolling) return;

        if (previewRef.current) {
          schedulePreviewHide();
        }
        scheduleResumeRef.current();
      });

      // 容器尺寸变化：重建缓存并重新定位
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          if (cancelled) return;
          const bsNow = bsRef.current;
          if (!bsNow) return;

          bsNow.refresh();
          measureMetrics(el);

          if (previewRef.current) {
            const nextPreview = {
              lineNum: previewRef.current.lineNum,
              top: el.clientHeight / 2,
            };
            previewRef.current = nextPreview;
            setPreview(nextPreview);
          }
          if (!scrollStateRef.current.userScrolling) {
            scrollToLineRef.current(scrollStateRef.current.lineNum, false);
          }
        });
        ro.observe(el);
      }

      // 首次创建后：按当前时间定位；否则回顶部（manual 开启 -inset；关闭 0）
      if (currentLine >= 0) {
        st.lineNum = currentLine;
        setCurrentLineNum(currentLine);
      }
      if (currentLine >= 0 && currentLine >= safeScrollStartLineRef.current) {
        scrollToLineRef.current(currentLine, false);
      } else {
        scrollToTopRef.current(false);
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
    // manualEnabled 变化时伪元素占位模型切换，需要 refresh + 重定位
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, manualEnabled]);

  // 卸载销毁
  useEffect(() => {
    return () => {
      const st = scrollStateRef.current;
      st.disposed = true;

      if (st.resumeTimer) {
        clearTimeout(st.resumeTimer);
        st.resumeTimer = null;
      }
      if (st.programScrollTimer) {
        clearTimeout(st.programScrollTimer);
        st.programScrollTimer = null;
      }
      if (st.previewHideTimer) {
        clearTimeout(st.previewHideTimer);
        st.previewHideTimer = null;
      }

      bsRef.current?.destroy();
      bsRef.current = null;
    };
  }, []);

  // 播放进度更新
  const lastTimeMsRef = useRef(currentTimeMs);

  useEffect(() => {
    const st = scrollStateRef.current;
    const lineNum = findLyricIndex(lines, currentTimeMs - offsetMs);

    const delta = currentTimeMs - lastTimeMsRef.current;
    lastTimeMsRef.current = currentTimeMs;

    const isSeek =
      delta < -SEEK_BACKWARD_TOLERANCE || delta > SEEK_JUMP_THRESHOLD;

    if (isSeek) {
      st.userScrolling = false;
      if (st.resumeTimer) {
        clearTimeout(st.resumeTimer);
        st.resumeTimer = null;
      }
      hidePreview();
    }

    const lineChanged = lineNum !== st.lineNum;
    if (lineChanged) {
      st.lineNum = lineNum;
      setCurrentLineNum(lineNum);
    }

    if (st.userScrolling && !isSeek) return;

    if (isSeek) {
      if (lineNum < 0 || lineNum < safeScrollStartLine) {
        scrollToTop(false);
      } else {
        scrollToLine(lineNum, false);
      }
      return;
    }

    // 非 seek：仅开启 manualScroll 时检测顶部占位是否露出并快速滚回。
    // 关闭 manualScroll 时 inset=0、顶部上限=0，不需要“把 ::before 滚出视口”的动作。
    const bs = bsRef.current;
    const wrapper = scrollRef.current;
    if (manualEnabledRef.current && !st.programScrolling && bs && wrapper) {
      const topLimit = getTopLimitY(bs, wrapper);
      if ((bs.y || 0) > topLimit + 1) {
        scrollToTop(true);
        return;
      }
    }

    if (!lineChanged) return;

    if (lineNum < 0 || lineNum < safeScrollStartLine) {
      scrollToTop(true);
      return;
    }

    scrollToLine(lineNum, true);
  }, [
    lines,
    currentTimeMs,
    offsetMs,
    safeScrollStartLine,
    scrollToLine,
    scrollToTop,
    getTopLimitY,
    hidePreview,
  ]);

  // 点击播放按钮：seek 到预览行
  const seekToPreview = useCallback(() => {
    const p = previewRef.current;
    if (!p) return;
    const item = linesRef.current[p.lineNum];
    if (!item) return;

    const st = scrollStateRef.current;

    st.userScrolling = false;
    if (st.resumeTimer) {
      clearTimeout(st.resumeTimer);
      st.resumeTimer = null;
    }
    hidePreview();

    st.lineNum = p.lineNum;
    setCurrentLineNum(p.lineNum);
    scrollToLineRef.current(p.lineNum, false);

    // 统一口径：对外 onSeek 使用秒（与 usePlayerActions.onSeek 一致）
    onSeekRef.current?.((item.startTime + offsetMsRef.current) / 1000);
  }, [hidePreview]);

  return {
    scrollRef,
    lyricLineRef,
    currentLineNum,
    /** 预览行号，-1 表示无预览 */
    previewLineNum: preview?.lineNum ?? -1,
    /** 操作条相对容器的 top（对齐线位置），null 表示无预览 */
    previewTop: preview?.top ?? null,
    /** 定位条是否启用 */
    manualEnabled,
    showTime,
    showPlayButton,
    seekToPreview,
  };
}
