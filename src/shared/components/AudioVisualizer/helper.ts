/** 已解析的主题色（默认值已兜底） */
export interface VisualizerColors {
  /** 主色（渐变起始 / 上轨 / 顶部柱），默认 #00f2fe */
  primary: string;
  /** 强调色（渐变终止 / 下轨 / 发光），默认 #a855f7 */
  accent: string;
}

/** 解析十六进制颜色（#rgb / #rrggbb）为 rgb 分量 */
function parseHex(color: string): [number, number, number] | null {
  let hex = color.trim().replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

/** 混合两个十六进制颜色，t ∈ [0,1]，返回 `r,g,b` 形式（供 rgba() 拼接） */
export function mixColor(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return a;
  const w = Math.min(1, Math.max(0, t));
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * w);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * w);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * w);
  return `${r},${g},${bl}`;
}

/** 给十六进制颜色附加透明度，返回 rgba() 字符串 */
export function withAlpha(color: string, alpha: number): string {
  return `rgba(${mixColor(color, color, 0)},${alpha})`;
}

/** 提取并平滑音频数据 (返回 0~1 的数组) */
export function getSmoothedValues(
  frequency: Uint8Array,
  points: number,
): number[] {
  const binCount = frequency.length;
  const values: number[] = [];

  for (let i = 0; i < points; i++) {
    // 取 70% 的有效频段
    const index = Math.floor((i / points) * (binCount * 0.7));
    const v1 = frequency[Math.max(0, index - 1)] || 0;
    const v2 = frequency[index] || 0;
    const v3 = frequency[Math.min(binCount - 1, index + 1)] || 0;

    // 均值平滑 + 非线性放大
    let v = Math.pow((v1 + v2 + v3) / 3 / 255, 0.8);
    values.push(v);
  }
  return values;
}

/** 基础垂直渐变缓存逻辑 (给 Bars 用)：主色 → 强调色 逐柱渐变 */
export function ensureGradients(
  ctx: CanvasRenderingContext2D,
  h: number,
  n: number,
  cache: { h: number; n: number; arr: CanvasGradient[] },
  colors: VisualizerColors,
) {
  if (cache.h === h && cache.n === n) return cache.arr;
  const arr: CanvasGradient[] = [];
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(
      0,
      `rgba(${mixColor(colors.primary, colors.accent, t)},.95)`,
    );
    g.addColorStop(
      1,
      `rgba(${mixColor(colors.primary, colors.accent, t)},.25)`,
    );
    arr.push(g);
  }
  cache.h = h;
  cache.n = n;
  cache.arr = arr;
  return arr;
}
