/**
 * 共享 Web Audio 图（fadeController 与 useAudioGraph 共用的底层）：
 *
 * 关键约束：HTMLMediaElement 只能创建一次 MediaElementAudioSourceNode
 * （跨所有 AudioContext），且「source → destination」链路必须终身保持，
 * 否则元素无声。因此这里按元素缓存唯一的图：
 *
 *   source → gain（默认 1，淡入淡出共用） → destination
 *
 * - useAudioGraph 的 AnalyserNode 从 source 分支连接（不影响主链路）；
 * - fadeController 通过 gain 做淡入淡出，与频谱分析天然共存；
 * - 未使用 Web Audio 能力时（无淡入淡出 / 无频谱），元素走原生输出，
 *   不创建任何节点。
 */
let sharedCtx: AudioContext | null = null;

export interface MediaElementGraph {
  source: MediaElementAudioSourceNode;
  gain: GainNode;
}

const graphCache = new WeakMap<HTMLMediaElement, MediaElementGraph>();

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (sharedCtx && sharedCtx.state === 'closed') {
    sharedCtx = null;
  }
  if (!sharedCtx) {
    const Ctor =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedCtx = new Ctor() as AudioContext;
    } catch {
      return null;
    }
  }
  return sharedCtx;
}

/** 获取（或首次创建）指定元素的共享图；创建失败（CORS 等）返回 null */
export function getOrCreateGraph(
  el: HTMLMediaElement,
): MediaElementGraph | null {
  const ctx = getAudioContext();
  if (!ctx) return null;

  let graph = graphCache.get(el);
  if (graph) return graph;

  try {
    const source = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.value = 1;
    // 主链路：source → gain → destination，终身保持
    source.connect(gain);
    gain.connect(ctx.destination);

    graph = { source, gain };
    graphCache.set(el, graph);
    return graph;
  } catch {
    // 元素已创建过 source / 跨域 CORS 受限
    return null;
  }
}

/** 获取（或首次创建）指定元素的 source 节点；失败返回 null */
export function getOrCreateSource(
  el: HTMLMediaElement,
): MediaElementAudioSourceNode | null {
  return getOrCreateGraph(el)?.source ?? null;
}

/** 获取指定元素共享图的输出 gain（默认不存在返回 null） */
export function getOutputGain(el: HTMLMediaElement): GainNode | null {
  return graphCache.get(el)?.gain ?? null;
}
