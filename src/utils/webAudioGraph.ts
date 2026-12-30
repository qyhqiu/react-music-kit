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
 *
 * 跨域降级：
 * - MediaElementAudioSourceNode 要求媒体满足 CORS，跨域且未开启 CORS
 *   时图会输出静音；
 * - 因此首次建图前先判断资源是否允许（同源 / blob / data / 已设置
 *   crossOrigin），不允许则返回 null，元素保持原生输出（无淡入淡出 /
 *   无频谱，但不会静音）。
 */
let sharedCtx: AudioContext | null = null;

export interface MediaElementGraph {
  source: MediaElementAudioSourceNode;
  gain: GainNode;
}

const graphCache = new WeakMap<HTMLMediaElement, MediaElementGraph>();
const SAFE_PROTOCOLS = new Set(['blob:', 'data:']);

/**
 * 手势内恢复共享 AudioContext。
 * 无用户手势创建的 context 会以 suspended 启动（浏览器自动播放策略），
 * 此时所有经图路由的声音整体静音；恢复一次，共享该 context 的所有元素全部生效。
 */
const resumeSharedCtx = () => {
  if (
    sharedCtx &&
    sharedCtx.state === 'suspended' &&
    typeof sharedCtx.resume === 'function'
  ) {
    sharedCtx.resume().catch(() => undefined);
  }
};

/** 已挂 'play' 恢复监听的元素（WeakSet：元素丢弃后自动清理，无需手动解绑） */
const playBoundEls = new WeakSet<HTMLMediaElement>();

/** 当前环境是否具备可构造的 Web Audio 能力 */
export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return (
    typeof w.AudioContext === 'function' ||
    typeof w.webkitAudioContext === 'function'
  );
}

/** URL 是否同源，或为无需 CORS 的 blob / data 资源 */
function isSafeUrl(url: string): boolean {
  if (!url || typeof window === 'undefined') return false;
  try {
    const base =
      typeof document !== 'undefined' ? document.baseURI : window.location.href;
    const parsed = new URL(url, base);
    if (SAFE_PROTOCOLS.has(parsed.protocol)) return true;
    const pageOrigin = window.location.origin;
    // opaque origin（file://、沙箱 iframe、about:blank 等）下 "null" === "null"
    // 不代表同源，保守降级，避免建图后静音
    if (!pageOrigin || pageOrigin === 'null') return false;
    return parsed.origin === pageOrigin;
  } catch {
    return false;
  }
}

/**
 * 按 URL + crossOrigin 判断是否允许接入 Web Audio（纯规则，切源前预判用）。
 *
 * 允许：同源 / blob: / data:，或已设置 crossOrigin（anonymous /
 * use-credentials / "" 等非 null 值，浏览器按 CORS 模式加载）。
 * 不允许：空地址；跨域且未设置 crossOrigin（创建 MediaElementSource 会静音）。
 *
 * 注意：只依据声明地址判断，无法感知 302 重定向后的真实源。
 */
export function isWebAudioUrlAllowed(
  url: string,
  crossOrigin: string | null = null,
): boolean {
  if (!url) return false;
  if (crossOrigin !== null) return true;
  return isSafeUrl(url);
}

/**
 * 元素当前资源是否允许首次接入共享 Web Audio 图（淡入淡出 / 频谱创建前判断）。
 *
 * 组合了环境能力与 URL 规则；空 src 返回 false，等资源就绪后再建图。
 * 已建图元素请用 hasWebAudioGraph 判断：图不可撤销，同一元素之后切到
 * 不兼容的跨域源仍会静音——useMedia / useAudioPlayer 的切源流程会据此
 * 自动重建媒体元素降级（新元素不建图，走原生输出）；直接自行操作元素
 * 的场景需在切源前处理。
 */
export function isWebAudioAllowed(el: HTMLMediaElement | null): boolean {
  if (!el || !isWebAudioSupported()) return false;
  return isWebAudioUrlAllowed(el.src || el.currentSrc, el.crossOrigin);
}

/** 指定元素是否已接入共享 Web Audio 图（图不可撤销，切源前据此判断） */
export function hasWebAudioGraph(el: HTMLMediaElement | null): boolean {
  if (!el) return false;
  return graphCache.has(el);
}

export function getAudioContext(): AudioContext | null {
  if (!isWebAudioSupported()) return null;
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
  const cached = graphCache.get(el);
  if (cached) return cached;
  // 跨域且未开启 CORS：不创建 MediaElementSource，保持原生输出（否则静音）
  if (!isWebAudioAllowed(el)) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  try {
    const source = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.value = 1;
    // 主链路：source → gain → destination，终身保持
    source.connect(gain);
    gain.connect(ctx.destination);

    const graph: MediaElementGraph = { source, gain };
    graphCache.set(el, graph);

    // 统一恢复入口（谁建图谁负责）：fade / EQ / 频谱等消费者无需各自实现 resume。
    // 1. 元素后续每次 'play'（用户手势内）恢复 context；
    // 2. 立即尝试一次——覆盖「播放中才建图」的场景（页面已有用户激活时直接成功，
    //    否则静默失败，等下一次 'play'）。
    if (!playBoundEls.has(el)) {
      playBoundEls.add(el);
      el.addEventListener('play', resumeSharedCtx);
    }
    resumeSharedCtx();

    return graph;
  } catch {
    // 元素已在其他上下文创建过 source / 创建失败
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
