let sharedCtx: AudioContext | null = null;

/**
 * source 必须缓存：createMediaElementSource 对同一元素只能调一次，
 * 且终身不能断开 destination，否则会没声音。
 * 拓宽为 HTMLMediaElement 以支持 Audio 和 Video。
 */
const sourceCache = new WeakMap<
  HTMLMediaElement,
  MediaElementAudioSourceNode
>();

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (sharedCtx && sharedCtx.state === 'closed') {
    sharedCtx = null;
  }
  if (!sharedCtx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return null;
    sharedCtx = new Ctx();
  }
  return sharedCtx;
}

export function getOrCreateSource(ctx: AudioContext, el: HTMLMediaElement) {
  let source = sourceCache.get(el);
  if (!source) {
    source = ctx.createMediaElementSource(el);
    // 必须连 destination 出声；此连接必须一直保留，绝对不能断开
    source.connect(ctx.destination);
    sourceCache.set(el, source);
  }
  return source;
}

export function normalizeFft(v: number) {
  const allowed = [32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  return allowed.includes(v) ? v : 256;
}
