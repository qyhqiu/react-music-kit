import { ensureGradients, type VisualizerColors } from './helper';

// --- 基础柱状 (Bars) ---
export const drawBars = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  bars: number,
  gradientCache: { h: number; n: number; arr: CanvasGradient[] },
  colors: VisualizerColors,
) => {
  const binCount = frequency.length;
  const n = Math.min(bars, binCount);
  const barW = w / n;
  const grads = ensureGradients(ctx, h, n, gradientCache, colors);

  for (let i = 0; i < n; i++) {
    const start = Math.floor((i * binCount) / n);
    const end = Math.max(start + 1, Math.floor(((i + 1) * binCount) / n));
    let sum = 0;
    for (let b = start; b < end; b++) sum += frequency[b];
    const v = sum / (end - start) / 255;

    const barH = Math.max(2, v * h * 0.9);
    const x = i * barW;
    const y = h - barH;

    ctx.fillStyle = grads[i];
    ctx.fillRect(x + 1, y, Math.max(1, barW - 2), barH);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(x + 1, y, Math.max(1, barW - 2), 2);
  }
};
export default drawBars;
