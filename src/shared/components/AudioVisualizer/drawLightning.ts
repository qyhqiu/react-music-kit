import { getSmoothedValues, type VisualizerColors } from './helper';

// --- 闪电脉冲 (Lightning) ---
export const drawLightning = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  _points?: number,
  colors?: VisualizerColors,
) => {
  const points = _points || 120;
  const step = w / (points - 1);
  const centerY = h / 2;
  const values = getSmoothedValues(frequency, points);

  const primary = colors?.primary ?? '#00f2fe';
  const accent = colors?.accent ?? '#a855f7';

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, primary);
  grad.addColorStop(0.5, accent);
  grad.addColorStop(1, primary);

  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter'; // 尖角
  ctx.shadowBlur = 10;
  ctx.shadowColor = accent;

  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const x = i * step;
    const amp = Math.max(1, values[i] * h * 0.45);
    const y = centerY - amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = points - 1; i >= 0; i--) {
    const x = i * step;
    const amp = Math.max(1, values[i] * h * 0.45);
    const y = centerY + amp;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
};

export default drawLightning;
