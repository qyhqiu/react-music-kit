import { useCallback, useEffect, useRef, useState } from 'react';

import BScroll from '@better-scroll/core';
import { findLyricIndex, type LyricLine } from 'lyric-kit';

// 用户停止手动滚动多久后恢复自动滚动（毫秒）
const RESUME_DELAY = 2000;

// 自动滚动动画时长（与 scrollToElement 的 time 参数一致）
const PROGRAM_SCROLL_DURATION = 300;
// 兜底清除 programScrolling 的延迟，略大于动画时长
const PROGRAM_SCROLL_TIMEOUT = PROGRAM_SCROLL_DURATION + 50;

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
  /** BScroll 额外配置，默认 { probeType: 3, click: true, mouseWheel: true } */
  bscrollOptions?: Record<string, unknown>;
}

export function useLyricScroll({
  lines,
  currentTimeMs,
  scrollStartLine = 0,
  offsetY = true,
  bscrollOptions,
}: UseLyricScrollOptions) {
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

  // BScroll 配置用 ref 持有，避免 options 对象变化导致实例重建
  const bscrollOptionsRef = useRef(bscrollOptions);
  bscrollOptionsRef.current = bscrollOptions;

  // 安全起始行：防止传入负数导致逻辑异常
  const safeScrollStartLine = Math.max(0, scrollStartLine);

  // 自动滚动到当前歌词行
  // scrollStartLine 只决定“从第几行开始触发”，偏移完全交给 offsetY
  const scrollToCurrentLine = useCallback(() => {
    const bs = bsRef.current;
    if (!bs) return;

    const st = scrollStateRef.current;
    // 未到第一行，或尚未达到自定义的起始滚动行，不自动滚动
    if (st.lineNum < 0) return;
    if (st.lineNum < safeScrollStartLine) return;

    // 越界防御：lines 与 DOM 不同步时不滚动，避免意外跳回顶部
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
  // BScroll 实例不再销毁，这里需要显式把滚动位置归零，
  // 否则旧歌的偏移会带到新歌（refresh 不会自动重置位置）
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
  // 首次有歌词时创建实例；之后切歌只调 refresh()，不再 destroy 重建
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

      // 已有实例：DOM 内容变了，重新计算滚动尺寸即可，不销毁重建
      if (bsRef.current) {
        bsRef.current.refresh();
        // refresh 后如果当前行已满足起始条件，同步一次位置
        if (st.lineNum >= safeScrollStartLine) {
          scrollToCurrentLineRef.current();
        }
        return;
      }

      // 首次创建：绑定一次事件监听，后续切歌无需重复绑定
      const bs = new BScroll(el, {
        probeType: 3,
        click: true,
        mouseWheel: true,
        ...bscrollOptionsRef.current,
      });
      bsRef.current = bs;
      st.disposed = false;
      st.programScrolling = false;

      // 用户主动交互（触摸 / 鼠标拖动 / 滚轮）时立即清除程序滚动标记，
      // 让紧随其后的 scroll 事件能被正确识别为用户滚动。
      // 注意：这里故意不清除 resumeTimer —— beforeScrollStart 在单纯 tap
      // 时也会触发，若在此清 timer 会导致 tap 后 userScrolling 永久为 true、
      // 自动滚动彻底失效。resumeTimer 的清除统一放在 scroll 事件中，
      // 只有用户真正产生滚动位移时才清除。
      const onUserInteract = () => {
        st.programScrolling = false;
        if (st.programScrollTimer) {
          clearTimeout(st.programScrollTimer);
          st.programScrollTimer = null;
        }
      };
      bs.on('beforeScrollStart', onUserInteract);
      bs.on('mousewheelStart', onUserInteract);

      // 自动滚动触发的 scroll 忽略；
      // 用户手动滚动（拖动 / 鼠标滚轮）时：
      //   1) 设置 userScrolling = true，暂停自动滚动
      //   2) 清除 resumeTimer，防止 timer 在用户滚动过程中到期、
      //      自动滚动打断用户操作（频繁滚动场景的核心）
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
    // 只依赖 lines：lines 变化时走 refresh 分支；实例销毁由组件卸载时的
    // 单独 effect 负责，不在这个 effect 里处理。
    // scheduleResume 依赖为空、scrollToCurrentLine 通过 ref 访问，
    // 均无需列入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines]);

  // 组件卸载时销毁 BScroll（仅一次）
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

  // 播放进度更新：按当前时间查找歌词行，行变化时更新高亮并自动滚动
  //（用户手动滚动期间不自动滚动；未到第一行时 findLyricIndex 返回 -1，不高亮任何行）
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
