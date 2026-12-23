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

/** 基础垂直渐变缓存逻辑 (给 Bars 用) */
export function ensureGradients(
  ctx: CanvasRenderingContext2D,
  h: number,
  n: number,
  cache: { h: number; n: number; arr: CanvasGradient[] },
) {
  if (cache.h === h && cache.n === n) return cache.arr;
  const arr: CanvasGradient[] = [];
  for (let i = 0; i < n; i++) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `hsla(${190 + i * 1.2}, 100%, 70%, .95)`);
    g.addColorStop(1, `hsla(${260 + i * 1.2}, 100%, 55%, .25)`);
    arr.push(g);
  }
  cache.h = h;
  cache.n = n;
  cache.arr = arr;
  return arr;
}
