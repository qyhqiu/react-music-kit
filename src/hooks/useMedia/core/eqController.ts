import type { EqController } from '../../../types';
import {
  getAudioContext,
  getOrCreateGraph,
} from '../../../utils/webAudioGraph';

export interface EqBandSpec {
  type: 'peaking' | 'lowshelf' | 'highshelf';
  frequency: number;
  gain: number;
  q?: number;
}

export interface EqConfig {
  enabled: boolean;
  /** 解析后的完整频段（三段快捷 / 预设 / 任意 bands 均归一为该形态） */
  bands: EqBandSpec[];
}

/** 默认 Q 值（1.1：图形均衡器常见取值，相邻频段平滑衔接） */
const DEFAULT_Q = 1.1;
/** 增益平滑时间常数（s）：setTargetAtTime，避免调整增益时产生 zipper 噪声 */
const GAIN_SMOOTH_TC = 0.02;
/** 禁用 / 重建时先把增益平滑回 0 再断开，避免响度跳变（爆音） */
const DETACH_GRACE_MS = 60;
/** 增益截断范围（dB），防止极端值爆音 */
const MAX_GAIN_DB = 12;

const clampDb = (v: number) =>
  Math.min(MAX_GAIN_DB, Math.max(-MAX_GAIN_DB, Number.isFinite(v) ? v : 0));

/** 频段结构签名（数量 / 类型 / 频率 / Q）：变化时需要重建滤波链 */
const bandsSignature = (bands: EqBandSpec[]) =>
  bands.map((b) => `${b.type}|${b.frequency}|${b.q ?? ''}`).join(',');

const toBands = (bands: EqBandSpec[]): EqBandSpec[] =>
  bands.map((b) => ({ ...b, gain: clampDb(b.gain) }));

/**
 * 均衡器控制器（三段快捷 / 内置预设 / 任意频段统一归一为滤波链）。
 *
 * 挂在共享 Web Audio 图上（source → EQ → gain → destination）：
 * - 启用时**动态插入** BiquadFilter 链；禁用 / 无图（CORS 不满足）时直通，
 *   不改变原生输出；
 * - 增益调整走 setTargetAtTime 平滑过渡（无 zipper）；
 * - 禁用 / 频段结构变化（切预设、改 bands）时先平滑回 0 再重建（无响度跳变）；
 * - 与淡入淡出（gain 在 EQ 之后）与频谱分析（Analyser 从 source 分支，
 *   读到的是 EQ 前的原始信号）天然共存。
 */
export function createEqController(initialConfig: EqConfig): EqController {
  let config = { ...initialConfig, bands: toBands(initialConfig.bands) };
  let el: HTMLMediaElement | null = null;
  let nodes: BiquadFilterNode[] | null = null;
  let detachTimer: ReturnType<typeof setTimeout> | null = null;
  /** 宽限期内待拆除的旧链：新链挂载前先把旧链尾从 gain 断开，避免新旧并行双声 */
  let pendingDetach: BiquadFilterNode[] | null = null;

  const clearDetachTimer = () => {
    if (detachTimer) {
      clearTimeout(detachTimer);
      detachTimer = null;
    }
  };

  const applyGains = (filters: BiquadFilterNode[], bands: EqBandSpec[]) => {
    const ctx = getAudioContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    filters.forEach((filter, i) => {
      filter.gain.setTargetAtTime(bands[i]?.gain ?? 0, t, GAIN_SMOOTH_TC);
    });
  };

  /**
   * 用户手势内恢复 AudioContext：
   * 建图常发生在手势前，此时 context 处于 suspended——元素声音经
   * source → EQ → gain → destination 路由，context 挂起即无声；
   * 挂在 'play' 事件（手势内触发）上恢复，与 useAudioGraph / fade 同模式。
   */
  const onPlay = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => undefined);
    }
  };

  /** 插入滤波链：source → f0 → f1 → … → gain */
  const attachFilters = () => {
    if (!el || nodes) return;
    const graph = getOrCreateGraph(el);
    const ctx = getAudioContext();
    // 无图（环境不支持 / CORS 不满足）：EQ 静默降级为直通，与淡入淡出一致
    if (!graph || !ctx || config.bands.length === 0) return;

    try {
      const created = config.bands.map((spec) => {
        const filter = ctx.createBiquadFilter();
        filter.type = spec.type;
        // 频率钳制：非正数会抛 NotSupportedError
        filter.frequency.value = Math.max(1, spec.frequency);
        filter.Q.value = spec.q ?? DEFAULT_Q;
        // 以 0dB 起步再平滑到目标增益：插入瞬间无跳变
        filter.gain.setValueAtTime(0, ctx.currentTime);
        return filter;
      });

      // 宽限期内存在待拆旧链：先断其尾与 gain 的连接（旧链死链化），
      // 避免新链挂载后新旧并行输出（双声）；旧链与 source 的连接由拆除定时器清理
      if (pendingDetach && pendingDetach.length > 0) {
        try {
          pendingDetach[pendingDetach.length - 1].disconnect(graph.gain);
        } catch {
          /* ignore */
        }
      }

      graph.source.disconnect(graph.gain);
      graph.source.connect(created[0]);
      for (let i = 0; i < created.length - 1; i++) {
        created[i].connect(created[i + 1]);
      }
      created[created.length - 1].connect(graph.gain);

      nodes = created;
      applyGains(created, config.bands);
      // 链已挂载：播放时需恢复 context（见 onPlay 注释）
      el.addEventListener('play', onPlay);
      // 播放中启用 EQ（元素已在播、不再触发 'play'）的兜底：
      // 页面已有用户激活时 resume 会成功，否则静默失败、等下次 'play'
      onPlay();
    } catch {
      nodes = null;
    }
  };

  /** 拆除滤波链，source 直连 gain（平滑回 0 后执行，无响度跳变）；拆除后可回调重建 */
  const detachFilters = (onDetached?: () => void) => {
    clearDetachTimer();
    const previous = pendingDetach;
    const current = nodes;
    if (!el || !current) {
      onDetached?.();
      return;
    }
    nodes = null;
    pendingDetach = current;

    const graph = getOrCreateGraph(el);
    if (!graph) {
      pendingDetach = null;
      onDetached?.();
      return;
    }

    // 上一轮待拆链还没拆（连续结构变化）：其尾已被死链化（无输出），
    // 立即断开与 source 的连接并释放，避免残留泄漏
    if (previous && previous !== current) {
      try {
        graph.source.disconnect(previous[0]);
        previous.forEach((filter) => filter.disconnect());
      } catch {
        /* ignore */
      }
    }
    const ctx = getAudioContext();
    try {
      if (ctx) {
        // 先把各段增益平滑回 0，宽限期内断开，避免直接切断造成响度跳变
        const t = ctx.currentTime;
        current.forEach((filter) => {
          filter.gain.cancelScheduledValues(t);
          filter.gain.setTargetAtTime(0, t, GAIN_SMOOTH_TC);
        });
      }
      detachTimer = setTimeout(() => {
        detachTimer = null;
        try {
          graph.source.disconnect(current[0]);
          // 仅当宽限期内未挂新链时才恢复 source → gain 直连；
          // 已有新链时 source 只应喂新链（直连会与新链并行造成双声）
          if (!nodes) {
            graph.source.connect(graph.gain);
          }
          current.forEach((filter) => filter.disconnect());
        } catch {
          /* ignore */
        }
        // 回调内 el 可能已变化（可空收窄丢失），destroy/bindElement 已兜底移除
        el?.removeEventListener('play', onPlay);
        if (pendingDetach === current) {
          pendingDetach = null;
        }
        onDetached?.();
      }, DETACH_GRACE_MS);
    } catch {
      pendingDetach = null;
      onDetached?.();
    }
  };

  const bindElement = (nextEl: HTMLMediaElement | null) => {
    if (el && el !== nextEl) {
      // 切元素（CORS 降级重建等）：旧链立即拆除，新元素按需重建
      clearDetachTimer();
      el.removeEventListener('play', onPlay);
      nodes = null;
      pendingDetach = null;
    }
    el = nextEl;
    if (el && config.enabled) {
      attachFilters();
    }
  };

  const updateConfig = (next: EqConfig) => {
    // 注意：不能 clearDetachTimer——若宽限期内再次更新（如连续调增益），
    // 取消定时器会导致待拆旧链永久残留，与新链并行输出（双声）；
    // 定时器回调自身已处理「新链已挂载」的竞态
    const nextBands = toBands(next.bands);
    const structureChanged =
      bandsSignature(nextBands) !== bandsSignature(config.bands);
    config = { ...next, bands: nextBands };

    if (!config.enabled) {
      if (nodes) detachFilters();
      return;
    }
    if (!nodes) {
      attachFilters();
      return;
    }
    if (structureChanged) {
      // 频段结构变化（切预设 / 改 bands）：平滑回 0 → 拆旧 → 0dB 起步挂新
      detachFilters(() => {
        if (config.enabled && el && !nodes) attachFilters();
      });
      return;
    }
    applyGains(nodes, config.bands);
  };

  const destroy = () => {
    clearDetachTimer();
    if (el) {
      el.removeEventListener('play', onPlay);
    }
    nodes = null;
    pendingDetach = null;
    el = null;
  };

  const isEnabled = () => config.enabled && nodes !== null;

  return { bindElement, updateConfig, destroy, isEnabled };
}
