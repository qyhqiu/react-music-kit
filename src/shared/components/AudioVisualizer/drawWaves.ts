import { getSmoothedValues, withAlpha, type VisualizerColors } from './helper';

// --- 平滑双轨填充波形 (Wave) ---
const drawWaves = (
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

  // 注意：不在这里调用 beginPath, 交由调用方统一控制
  const traceCurve = (isTop: boolean, reverse = false) => {
    if (!reverse) {
      // 正向：x 从 0 → w
      for (let i = 0; i < points; i++) {
        const x = i * step;
        const amp = Math.max(2, values[i] * h * 0.45);
        const y = isTop ? centerY - amp : centerY + amp;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevX = (i - 1) * step;
          const prevAmp = Math.max(2, values[i - 1] * h * 0.45);
          const prevY = isTop ? centerY - prevAmp : centerY + prevAmp;
          const cpX = (prevX + x) / 2;
          ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
        }
      }
    } else {
      // 反向：x 从 w → 0（第一条用 lineTo 接前一条曲线）
      for (let i = points - 1; i >= 0; i--) {
        const x = i * step;
        const amp = Math.max(2, values[i] * h * 0.45);
        const y = isTop ? centerY - amp : centerY + amp;
        if (i === points - 1) {
          ctx.lineTo(x, y);
        } else {
          const nextX = (i + 1) * step;
          const nextAmp = Math.max(2, values[i + 1] * h * 0.45);
          const nextY = isTop ? centerY - nextAmp : centerY + nextAmp;
          const cpX = (x + nextX) / 2;
          ctx.bezierCurveTo(cpX, nextY, cpX, y, x, y);
        }
      }
    }
  };

  // ---- 1. 填充：上曲线正向 + 下曲线反向，组成闭合区域 ----
  ctx.beginPath();
  traceCurve(true);
  traceCurve(false, true);
  ctx.closePath();

  const primary = colors?.primary ?? '#4fd1ff';
  const accent = colors?.accent ?? '#a855f7';

  const fillGrad = ctx.createLinearGradient(0, 0, w, 0);
  fillGrad.addColorStop(0, withAlpha(primary, 0.3));
  fillGrad.addColorStop(0.5, withAlpha(accent, 0.15));
  fillGrad.addColorStop(1, withAlpha(primary, 0.3));
  ctx.fillStyle = fillGrad;
  ctx.fill();

  // ---- 2. 描边两条曲线（各自独立路径）----
  ctx.save();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowBlur = 8;

  ctx.beginPath();
  traceCurve(true);
  ctx.strokeStyle = primary;
  ctx.shadowColor = withAlpha(primary, 0.8);
  ctx.stroke();

  ctx.beginPath();
  traceCurve(false);
  ctx.strokeStyle = accent;
  ctx.shadowColor = withAlpha(accent, 0.8);
  ctx.stroke();

  ctx.restore();
};

export default drawWaves;
