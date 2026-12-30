import { getSmoothedValues, type VisualizerColors } from './helper';

// --- 双轨曲线 (DoubleLine) ---
export const drawDoubleLine = (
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

  const drawCurveLine = (isTop: boolean, color: string) => {
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const x = i * step;
      const amp = Math.max(2, values[i] * h * 0.4);
      const y = isTop ? centerY - amp - 4 : centerY + amp + 4;

      if (i === 0) ctx.moveTo(x, y);
      else {
        const prevX = (i - 1) * step;
        const prevAmp = Math.max(2, values[i - 1] * h * 0.4);
        const prevY = isTop ? centerY - prevAmp - 4 : centerY + prevAmp + 4;
        const cpX = (prevX + x) / 2;
        ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 8;
    ctx.shadowColor = color;
    ctx.stroke();
  };

  drawCurveLine(true, colors?.primary ?? '#4facfe');
  drawCurveLine(false, colors?.accent ?? '#00f2fe');
  ctx.shadowBlur = 0;
};

export default drawDoubleLine;
