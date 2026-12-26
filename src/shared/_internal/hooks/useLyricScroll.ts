import { useCallback, useEffect, useRef, useState } from 'react';

import BScroll from '@better-scroll/core';
// 仅类型增强：让 BScrollOptions 识别 mouseWheel 字段；
// 编译后移除，不产生运行时依赖；插件注册仍在 Lrc / Yrc 顶层 BScroll.use(MouseWheel)
import type {} from '@better-scroll/mouse-wheel';
import { findLyricIndex, type LyricLine } from 'lyric-kit';

import { useEnableMouseWheel, useIsPC } from './useMediaQuery';

// 用户停止手动滚动多久后恢复自动滚动（毫秒）
const RESUME_DELAY = 2000;

// 自动滚动动画时长（与 scrollToElement 的 time 参数一致）
const PROGRAM_SCROLL_DURATION = 300;
// 兜底清除 programScrolling 的延迟，略大于动画时长
const PROGRAM_SCROLL_TIMEOUT = PROGRAM_SCROLL_DURATION + 50;

type BScrollOptions = NonNullable<ConstructorParameters<typeof BScroll>[1]>;

export interface LyricLineBase {
  /** 该行开始时间（毫秒） */
  startTime: number;
}

export interface UseLyricScrollOptions {
  /** 歌词行列表 */
  lines: LyricLine[];
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /**
   * 从第几行（0-based）开始触发自动滚动，默认 0 表示第一行就滚动。
   * 只控制“触发时机”，不控制“当前行在屏幕上的偏移位置”。
   */
  scrollStartLine?: number;
  /**
   * 传给 scrollToElement 的 offsetY：
   * - true（默认）：滚到目标元素的中心位置
   * - 数字：相对于目标元素的纵轴像素偏移（负值向上偏移）
   */
  offsetY?: boolean | number;
  /**
   * 可选 BScroll 配置覆盖。
   * Hook 会先生成设备默认值（probeType / click / bounce / mouseWheel），
   * 再合并此对象，调用方字段优先。
   * 插件注册由 Lrc / Yrc 顶层 BScroll.use(...) 完成。
   */
  bscrollOptions?: BScrollOptions;
}

export function useLyricScroll({
  lines,
  currentTimeMs,
  scrollStartLine = 0,
  offsetY = true,
  bscrollOptions,
}: UseLyricScrollOptions) {
  const isPC = useIsPC();
  const enableMouseWheel = useEnableMouseWheel();

  const isPCRef = useRef(isPC);
  isPCRef.current = isPC;
  const enableMouseWheelRef = useRef(enableMouseWheel);
  enableMouseWheelRef.current = enableMouseWheel;

  // -1 表示当前时间尚未到达第一行
  const [currentLineNum, setCurrentLineNum] = useState(-1);

  const scrollRef = useRef<HTMLDivElement>(null); // 滚动容器
  const lyricLineRef = useRef<HTMLDivElement>(null); // 歌词行容器
  const bsRef = useRef<BScroll | null>(null); // BScroll 实例，仅创建一次

  // 滚动状态：事件回调里读取（注册后闭包会过期，不能用 state）
  const scrollStateRef = useRef({
    lineNum: -1, // 当前歌词行，-1 表示尚未开始
    userScrolling: false, // 用户是否正在手动滚动（期间暂停自动滚动）
    programScrolling: false, // 是否正在执行自动滚动（区分 scroll 事件来源）
    disposed: false, // BScroll 是否已销毁，防止 destroy 后事件回调再次启动 timer
    resumeTimer: null as number | null, // 恢复自动滚动的计时器
    programScrollTimer: null as number | null, // 兜底清除 programScrolling 的计时器
  });

  // 覆盖配置用 ref 持有：只在创建实例时读取，不因对象引用变化重建实例
  const bscrollOptionsRef = useRef(bscrollOptions);
  bscrollOptionsRef.current = bscrollOptions;

  // 安全起始行：防止传入负数导致逻辑异常
  const safeScrollStartLine = Math.max(0, scrollStartLine);

  // 自动滚动到当前歌词行
  const scrollToCurrentLine = useCallback(() => {
    const bs = bsRef.current;
    if (!bs) return;

    const st = scrollStateRef.current;
    if (st.lineNum < 0) return;
    if (st.lineNum < safeScrollStartLine) return;

    // 越界防御：lines 与 DOM 不同步时不滚动
    const children = lyricLineRef.current?.children;
    if (!children || st.lineNum >= children.length) return;

    st.programScrolling = true;
    // 兜底：若目标位置与当前位置相同，BScroll 不会触发 scrollEnd，
    // 用计时器在动画时长后强制清除标记，避免后续用户滚动被忽略
    if (st.programScrollTimer) clearTimeout(st.programScrollTimer);
    st.programScrollTimer = window.setTimeout(() => {
      st.programScrollTimer = null;
      st.programScrolling = false;
    }, PROGRAM_SCROLL_TIMEOUT);

    const el = children[st.lineNum] as HTMLElement;
    // offsetY: true 居中；数字则相对于目标元素做像素偏移（负值向上）
    bs.scrollToElement(el, PROGRAM_SCROLL_DURATION, 0, offsetY);
  }, [safeScrollStartLine, offsetY]);

  // 用 ref 持有最新的 scrollToCurrentLine，避免 offsetY / scrollStartLine 变化时
  // 因依赖链变化导致 BScroll 被销毁重建、丢失用户滚动位置
  const scrollToCurrentLineRef = useRef(scrollToCurrentLine);
  scrollToCurrentLineRef.current = scrollToCurrentLine;

  // 用户停止手动操作 RESUME_DELAY 毫秒后：恢复自动滚动并滚回当前行
  // 只在 scrollEnd 中调用，避免 scroll 事件反复重置计时器
  // 依赖为空数组：始终通过 ref 调用最新的 scrollToCurrentLine
  const scheduleResume = useCallback(() => {
    const st = scrollStateRef.current;
    if (st.resumeTimer) clearTimeout(st.resumeTimer);
    st.resumeTimer = window.setTimeout(() => {
      st.resumeTimer = null;
      st.userScrolling = false;
      st.programScrolling = false;
      scrollToCurrentLineRef.current();
    }, RESUME_DELAY);
  }, []);

  // 切歌后重置歌词行与滚动状态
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

    // 切歌瞬间滚动归零；实例可能尚未创建（首帧无歌词），用可选链
    bsRef.current?.scrollTo(0, 0, 0);
  }, [lines]);

  // 歌词渲染后初始化或刷新 BScroll
  useEffect(() => {
    if (!lines.length) return;

    const el = scrollRef.current;
    if (!el) return;

    const st = scrollStateRef.current;
    let cancelled = false;

    // 等 React 完成 DOM 提交后再初始化 / 刷新，
    // 确保 lyricLineRef.current.children 已经是新歌词的行数
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;

      // 已有实例：DOM 内容变了，重新计算滚动尺寸即可
      if (bsRef.current) {
        bsRef.current.refresh();
        // refresh 后如果当前行已满足起始条件，同步一次位置
        if (st.lineNum >= safeScrollStartLine) {
          scrollToCurrentLineRef.current();
        }
        return;
      }

      const pc = isPCRef.current;
      const wheel = enableMouseWheelRef.current;

      // 设备能力默认值：禁用插件时不设置字段（不写 false）
      const deviceDefaults: BScrollOptions = {
        probeType: 3,
        click: true,
        // PC 默认关闭回弹；移动端默认开启，更接近原生惯性
        bounce: !pc,
      };

      if (wheel) {
        deviceDefaults.mouseWheel = {};
      }

      // 调用方显式配置优先
      const mergedOptions: BScrollOptions = {
        ...deviceDefaults,
        ...bscrollOptionsRef.current,
      };

      const bs = new BScroll(el, mergedOptions);
      bsRef.current = bs;
      st.disposed = false;
      st.programScrolling = false;

      const onUserInteract = () => {
        st.programScrolling = false;
        if (st.programScrollTimer) {
          clearTimeout(st.programScrollTimer);
          st.programScrollTimer = null;
        }
      };
      bs.on('beforeScrollStart', onUserInteract);

      // 只有最终配置启用了 mouseWheel 才绑定插件事件，避免未知事件警告
      if (mergedOptions.mouseWheel) {
        bs.on('mousewheelStart', onUserInteract);
      }

      bs.on('scroll', () => {
        if (st.programScrolling) return;
        st.userScrolling = true;
        if (st.resumeTimer) {
          clearTimeout(st.resumeTimer);
          st.resumeTimer = null;
        }
      });

      bs.on('scrollEnd', () => {
        // 已销毁则不再处理，防止 destroy 过程中意外触发导致 timer 无人清理
        if (st.disposed) return;

        // 自动滚动动画结束：清除标记与兜底计时器，不启动恢复计时器
        if (st.programScrolling) {
          st.programScrolling = false;
          if (st.programScrollTimer) {
            clearTimeout(st.programScrollTimer);
            st.programScrollTimer = null;
          }
          return;
        }

        // 用户滚动结束（含惯性）：开始恢复计时
        // 每次 scrollEnd 都会覆盖旧 timer，确保以最后一次滚动结束为准
        scheduleResume();
      });

      // 首次创建后如果已到达起始滚动行，同步一次当前行
      if (st.lineNum >= safeScrollStartLine) {
        scrollToCurrentLineRef.current();
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
    // 只依赖 lines：lines 变化时走 refresh 分支；
    // 设备能力与 bscrollOptions 通过 ref 读取，不触发重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines]);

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

      bsRef.current?.destroy();
      bsRef.current = null;
    };
  }, []);

  // 播放进度更新：查找歌词行，行变化时高亮并自动滚动
  useEffect(() => {
    const lineNum = findLyricIndex(lines, currentTimeMs);
    if (lineNum === scrollStateRef.current.lineNum) return;

    scrollStateRef.current.lineNum = lineNum;
    setCurrentLineNum(lineNum);

    if (
      lineNum >= safeScrollStartLine &&
      !scrollStateRef.current.userScrolling
    ) {
      scrollToCurrentLine();
    }
  }, [lines, currentTimeMs, scrollToCurrentLine, safeScrollStartLine]);

  return {
    scrollRef,
    lyricLineRef,
    currentLineNum,
  };
}
