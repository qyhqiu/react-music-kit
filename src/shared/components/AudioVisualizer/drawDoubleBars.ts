import { getSmoothedValues, type VisualizerColors } from './helper';

// --- 双轨柱状 (DoubleBars) ---
export const drawDoubleBars = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  _points?: number,
  colors?: VisualizerColors,
) => {
  const points = _points || 80;
  const gap = w / points;
  const barW = gap * 0.5;
  const centerY = h / 2;
  const values = getSmoothedValues(frequency, points);
  const half = Math.floor(points / 2);

  for (let i = 0; i < points; i++) {
    const topAmp = Math.max(2, values[i] * h * 0.42);
    const botAmp = Math.max(2, values[(i + half) % points] * h * 0.42);
    const x = i * gap + (gap - barW) / 2;

    ctx.fillStyle = colors?.primary ?? '#4facfe';
    ctx.beginPath();
    if (ctx.roundRect)
      ctx.roundRect(x, centerY - topAmp - 2, barW, topAmp, [
        barW / 2,
        barW / 2,
        0,
        0,
      ]);
    else ctx.rect(x, centerY - topAmp - 2, barW, topAmp);
    ctx.fill();

    ctx.fillStyle = colors?.accent ?? '#a855f7';
    ctx.beginPath();
    if (ctx.roundRect)
      ctx.roundRect(x, centerY + 2, barW, botAmp, [0, 0, barW / 2, barW / 2]);
    else ctx.rect(x, centerY + 2, barW, botAmp);
    ctx.fill();
  }
};

export default drawDoubleBars;
