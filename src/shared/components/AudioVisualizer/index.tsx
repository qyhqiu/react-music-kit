import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { useAudioGraph } from '../../../hooks/useAudioGraph';

import drawBars from './drawBars';
import drawDoubleBars from './drawDoubleBars';
import drawDoubleLine from './drawDoubleLine';
import drawLightning from './drawLightning';
import drawRoundedBarWave from './drawRoundedBarWave';
import drawVertLines from './drawVertLines';
import drawWaves from './drawWaves';
import type { VisualizerColors } from './helper';

export type AudioVisualizerMode =
  | 'bars'
  | 'barWave'
  | 'vertLines'
  | 'lightning'
  | 'doubleLine'
  | 'doubleBars'
  | 'waves';

/** 自定义主题色（缺省用默认霓虹配色） */
export interface VisualizerTheme {
  /** 主色（渐变起始 / 上轨 / 顶部柱），默认 `#00f2fe` */
  primary?: string;
  /** 强调色（渐变终止 / 下轨 / 发光），默认 `#a855f7` */
  accent?: string;
}

const DEFAULT_COLORS: VisualizerColors = {
  primary: '#00f2fe',
  accent: '#a855f7',
};

export interface AudioVisualizerProps {
  /** 任意媒体元素（audio 或 video），均可作为 Web Audio 源 */
  mediaEl: HTMLMediaElement | null;
  /**
   * 频谱可视化模式（可选，默认 'bars'）
   *
   * - `bars`: 基础渐变柱状图（底部对齐）
   * - `barWave`: 圆头对称音浪柱（上下对称，居中）
   * - `vertLines`: 垂直对称细线（上下对称，居中）
   * - `lightning`: 闪电脉冲波形（上下贴合，尖角连接）
   * - `doubleLine`: 双轨平滑曲线（上下两条独立线条）
   * - `doubleBars`: 双轨柱状图（上下两排对称的圆角柱子）
   * - `waves`: 双轨平滑填充波形（上下曲线闭合，带渐变填充）
   */
  mode?: AudioVisualizerMode;
  /** 柱形波形模式下的采样点数量（可选，默认48） */
  bars?: number;
  /** 波形模式下的采样点数量（可选，默认100） */
  wavePoints?: number;
  /**
   * 自定义主题色：primary（主色）/ accent（强调色），缺省默认霓虹配色。
   * 各模式内部由这两个颜色派生渐变 / 发光色，运行时切换即时生效。
   */
  theme?: VisualizerTheme;
  /**
   * 最大帧率（降帧省电），默认 0 = 不限帧（rAF 全速）。
   * 如 `fps={30}` 表示最高 30fps，适合后台 / 省电场景；运行时切换即时生效。
   */
  fps?: number;
  /**
   * 音频暂停时是否清空柱高/波形（可选，默认 true)
   * - `false`：暂停时保留画布，但将频谱数据置零重绘，柱子高度清空归零
   * - `true`：暂停时自动停帧，画面自然定格
   */
  pauseWhenPaused?: boolean;
  /**
   * 暂停时隐藏画布（visibility: hidden，不占交互、不销毁画布），默认 false。
   * 与 pauseWhenPaused 组合：暂停定格 + 隐藏，恢复播放自动显现。
   */
  hiddenWhenPaused?: boolean;
  /** 音频解析或初始化失败时的回调，用于外部进行 UI 提示（如 Toast） */
  onError?: (reason: string) => void;
  style?: CSSProperties;
  className?: string;
}

export const AudioVisualizer = ({
  mediaEl,
  mode = 'bars',
  bars = 48,
  wavePoints = 100,
  pauseWhenPaused = true,
  theme,
  fps = 0,
  hiddenWhenPaused = false,
  onError,
  className,
  style,
}: AudioVisualizerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 缓存准确的 CSS 宽高，避免在 draw 中被取整误差影响（防强制回流）
  const sizeRef = useRef({ w: 0, h: 0 });

  // 参数存入 ref，避免因 props 变化引起 useAudioGraph 回调频繁重建
  const paramsRef = useRef({
    mode,
    bars,
    wavePoints,
    colors: { ...DEFAULT_COLORS, ...theme } as VisualizerColors,
  });

  useEffect(() => {
    paramsRef.current = {
      mode,
      bars,
      wavePoints,
      colors: { ...DEFAULT_COLORS, ...theme } as VisualizerColors,
    };
  }, [mode, bars, wavePoints, theme]);

  // 渐变缓存(针对 bars 模式)
  const gradientsRef = useRef<{ h: number; n: number; arr: CanvasGradient[] }>({
    h: 0,
    n: 0,
    arr: [],
  });

  // 统一入口：路由调用独立函数
  const draw = useCallback((frequency: Uint8Array) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 直接读取缓存的 CSS 尺寸，彻底告别 clientWidth 的强制回流和精度丢失
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;

    // 先清屏，再判断数据是否为空（避免残留上一帧）
    ctx.clearRect(0, 0, w, h);
    if (frequency.length === 0) return;

    const {
      mode: currentMode,
      bars: currentBars,
      wavePoints: currentPoints,
      colors,
    } = paramsRef.current;

    switch (currentMode) {
      case 'waves':
        drawWaves(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'barWave':
        drawRoundedBarWave(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'vertLines':
        drawVertLines(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'lightning':
        drawLightning(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'doubleLine':
        drawDoubleLine(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'doubleBars':
        drawDoubleBars(ctx, w, h, frequency, currentPoints, colors);
        break;
      case 'bars':
      default:
        drawBars(
          ctx,
          w,
          h,
          frequency,
          currentBars,
          gradientsRef.current,
          colors,
        );
        break;
    }
  }, []);

  // 降帧省电：fps → minInterval（0 = 不限帧），经 optionsRef 动态读取，切换即时生效
  const minInterval = fps > 0 ? Math.round(1000 / fps) : 0;

  // 性能模式：onFrame 直绘，零 React 渲染
  // 只要 mediaEl 传入且内部 pauseWhenPaused 生效，暂停时会自然停帧，无需额外控制
  const { error } = useAudioGraph(mediaEl, {
    fftSize: 256,
    smoothing: 0.82,
    minInterval,
    pauseWhenPaused, // 暂停时自动停帧，画面自然定格
    enableWaveform: false,
    minDecibels: -85,
    maxDecibels: -25,
    onFrame: (f) => draw(f.frequency),
  });

  // ⚡ 错误回调：如果解析出错且有传入 onError，则抛出给外部
  useEffect(() => {
    if (error && onError) {
      onError(error);
    }
  }, [error, onError]);

  // 暂停状态（隐藏画布用）：跟随 mediaEl 的 play/pause/ended 事件
  const [paused, setPaused] = useState(() => mediaEl?.paused ?? true);

  useEffect(() => {
    if (!mediaEl) return;
    const update = () => setPaused(mediaEl.paused);
    update();
    mediaEl.addEventListener('play', update);
    mediaEl.addEventListener('pause', update);
    mediaEl.addEventListener('ended', update);
    return () => {
      mediaEl.removeEventListener('play', update);
      mediaEl.removeEventListener('pause', update);
      mediaEl.removeEventListener('ended', update);
    };
  }, [mediaEl]);

  // 画布尺寸监控与自适应（含 DPR 感知、rAF 节流防抖）
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    let rafId = 0; // 用于 rAF 节流，合并同一帧内的多次触发

    const resize = () => {
      // 拦截：如果已经在下一帧的队列中，直接返回（节流）
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0; // 执行后清空 ID

        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        const dpr = window.devicePixelRatio || 1;

        // 检查 CSS 尺寸和 dpr 是否真正发生变化，未变则跳过
        if (w === lastW && h === lastH && dpr === lastDpr) return;

        lastW = w;
        lastH = h;
        lastDpr = dpr;

        // 缓存当前精确的 CSS 尺寸供 draw 使用
        sizeRef.current = { w, h };

        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);

        const ctx = canvas.getContext('2d');
        ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

        gradientsRef.current.h = 0; // 失效渐变缓存
      });
    };

    resize();

    const target = canvas.parentElement ?? canvas;
    const ro = new ResizeObserver(resize);
    ro.observe(target);
    window.addEventListener('resize', resize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId); // 清理残留的 raf
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (error) return null; // 出错时不渲染 Canvas

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        visibility: hiddenWhenPaused && paused ? 'hidden' : 'visible',
        ...style,
      }}
    />
  );
};
