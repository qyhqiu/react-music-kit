import { getSmoothedValues, mixColor, type VisualizerColors } from './helper';

// --- 垂直细线 (VertLines) ---
export const drawVertLines = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  _points?: number,
  colors?: VisualizerColors,
) => {
  const points = _points || 100;
  const centerY = h / 2;
  const gap = w / points;
  const lineWidth = 2;
  const values = getSmoothedValues(frequency, points);

  const gradient = ctx.createLinearGradient(0, 0, w, 0);
  const primary = colors?.primary ?? '#00f2fe';
  const accent = colors?.accent ?? '#a855f7';
  gradient.addColorStop(0, primary);
  gradient.addColorStop(0.5, `rgb(${mixColor(primary, accent, 0.4)})`);
  gradient.addColorStop(1, `rgb(${mixColor(primary, accent, 0.7)})`);
  ctx.fillStyle = gradient;

  for (let i = 0; i < points; i++) {
    const amp = Math.max(2, values[i] * h * 0.45);
    const x = i * gap + (gap - lineWidth) / 2;
    const y = centerY - amp;
    const height = amp * 2;

    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, lineWidth, height, lineWidth / 2);
    else ctx.rect(x, y, lineWidth, height);
    ctx.fill();
  }
};

export default drawVertLines;
