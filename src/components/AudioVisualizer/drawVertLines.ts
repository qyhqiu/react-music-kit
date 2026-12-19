import { getSmoothedValues } from './helper';

// --- 垂直细线 (VertLines) ---
export const drawVertLines = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  _points?: number,
) => {
  const points = _points || 100;
  const centerY = h / 2;
  const gap = w / points;
  const lineWidth = 2;
  const values = getSmoothedValues(frequency, points);

  const gradient = ctx.createLinearGradient(0, 0, w, 0);
  gradient.addColorStop(0, '#00f2fe');
  gradient.addColorStop(0.5, '#4facfe');
  gradient.addColorStop(1, '#667eea');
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
