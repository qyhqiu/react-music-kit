import { getSmoothedValues, mixColor, type VisualizerColors } from './helper';

// --- 圆头对称音浪柱 (RoundedBarWave) ---
export const drawRoundedBarWave = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frequency: Uint8Array,
  _points?: number,
  colors?: VisualizerColors,
) => {
  const barCount = _points || 80;
  const centerY = h / 2;
  const paddingX = 10;
  const availableWidth = w - paddingX * 2;
  const gap = availableWidth / barCount;
  const barWidth = gap * 0.4;

  const values = getSmoothedValues(frequency, barCount);

  const hGradient = ctx.createLinearGradient(0, 0, w, 0);
  const primary = colors?.primary ?? '#4fd1ff';
  const accent = colors?.accent ?? '#a855f7';
  hGradient.addColorStop(0, primary);
  hGradient.addColorStop(0.5, `rgb(${mixColor(primary, accent, 0.4)})`);
  hGradient.addColorStop(1, accent);
  ctx.fillStyle = hGradient;

  for (let i = 0; i < barCount; i++) {
    let barH = values[i] * h * 0.85;
    if (barH < barWidth) barH = barWidth; // 最小高度限制为宽度，变成圆点

    const x = paddingX + i * gap + (gap - barWidth) / 2;
    const y = centerY - barH / 2;

    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
    else ctx.rect(x, y, barWidth, barH);
    ctx.fill();
  }
};

export default drawRoundedBarWave;
