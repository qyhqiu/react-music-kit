import type {
  FadeController,
  FadeCurve,
} from '../../../types/media/media-fade';
import {
  getAudioContext,
  getOrCreateGraph,
  getOutputGain,
  isWebAudioAllowed,
  isWebAudioSupported,
} from '../../../utils/webAudioGraph';

export interface FadeConfig {
  enabled: boolean;
  fadeInDuration: number;
  fadeOutDuration: number;
  switchFadeOutDuration: number;
  /** 渐变曲线，默认 'linear' */
  curve: FadeCurve;
}

const EQUAL_POWER_POINTS = 64;

/** 等功率（sin²）插值曲线：中点快速通过、两端缓进缓出，听感比线性更平滑 */
function buildEqualPowerCurve(
  current: number,
  target: number,
  points = EQUAL_POWER_POINTS,
): Float32Array {
  const curve = new Float32Array(points);
  for (let i = 0; i < points; i++) {
    const x = i / (points - 1);
    const w = Math.sin((Math.PI / 2) * x) ** 2;
    curve[i] = current + (target - current) * w;
  }
  return curve;
}

export function createFadeController(
  initialConfig: FadeConfig,
): FadeController {
  let config = { ...initialConfig };
  let el: HTMLMediaElement | null = null;
  let pauseToken = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  // 配置开启 + 环境支持 + 当前元素资源允许接入 Web Audio
  // （跨域且未设置 crossOrigin 时为 false，淡入淡出整体降级为无效果）
  const isEnabled = () =>
    config.enabled && (el ? isWebAudioAllowed(el) : isWebAudioSupported());

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  // 共享图：source → gain → destination（与 useAudioGraph 频谱分析共用同一 source）
  const ensureGain = (): GainNode | null => {
    if (!el || !isEnabled()) return null;
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      // 必须在用户手势内调用；不 await，避免阻塞 play
      ctx.resume().catch(() => {});
    }
    return getOrCreateGraph(el)?.gain ?? null;
  };

  const rampTo = (target: number, durationMs: number): Promise<void> => {
    const gain = ensureGain();
    const ctx = getAudioContext();
    if (!gain || !ctx) return Promise.resolve();

    clearTimer();
    const now = ctx.currentTime;
    const current = gain.gain.value;
    const durationSec = Math.max(0, durationMs) / 1000;

    // 已经接近目标值，直接落位，避免无意义等待
    if (Math.abs(current - target) < 0.001) {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(target, now);
      } catch {
        /* ignore */
      }
      return Promise.resolve();
    }

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(current, now);
      if (durationSec <= 0) {
        gain.gain.setValueAtTime(target, now);
        return Promise.resolve();
      }
      if (config.curve === 'equal-power') {
        gain.gain.setValueCurveAtTime(
          buildEqualPowerCurve(current, target),
          now,
          durationSec,
        );
      } else {
        gain.gain.linearRampToValueAtTime(target, now + durationSec);
      }
    } catch {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        timer = null;
        // 被 cancel 或新 ramp 覆盖：直接结束当前 Promise，避免调用方挂起
        resolve();
      }, durationMs);
    });
  };

  const prepareFadeIn = () => {
    const gain = ensureGain();
    const ctx = getAudioContext();
    if (!gain || !ctx) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
    } catch {
      /* ignore */
    }
  };

  const fadeIn = (duration = config.fadeInDuration) => {
    if (!ensureGain()) return Promise.resolve();
    return rampTo(1, duration);
  };

  const fadeOut = (duration = config.fadeOutDuration) => {
    if (!ensureGain()) return Promise.resolve();
    return rampTo(0, duration);
  };

  const pauseWithFadeOut = (
    pause: () => void,
    duration = config.fadeOutDuration,
  ) => {
    if (!ensureGain()) {
      pause();
      return Promise.resolve();
    }

    const token = ++pauseToken;
    return fadeOut(duration).then(() => {
      if (token === pauseToken) {
        pause();
      }
    });
  };

  /**
   * 中断进行中的淡入淡出（作废 token + 清 timer），**不改变 gain 值**。
   * 用于暂停 / 切源链路：el.pause() 后浏览器仍有约几十 ms 的去咔哒尾巴在输出，
   * 若此刻把 gain 瞬跳回 1（cancel 行为），尾巴会以满增益放出形成爆音。
   */
  const abortFade = () => {
    pauseToken += 1;
    clearTimer();
  };

  /** 中断淡入淡出并恢复 gain=1（仅在确认元素已无声时调用：play 失败兜底 / 关闭淡入淡出） */
  const cancel = () => {
    abortFade();

    if (!el) return;
    const gain = getOutputGain(el);
    if (!gain) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(1, now);
    } catch {
      /* ignore */
    }
  };

  const destroy = () => {
    cancel();
    el = null;
  };

  const bindElement = (nextEl: HTMLMediaElement | null) => {
    // 切元素前先把旧元素 gain 恢复为 1（避免旧元素无声）
    if (el && el !== nextEl) {
      const gain = getOutputGain(el);
      if (gain) {
        const ctx = getAudioContext();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(1, now);
          } catch {
            /* ignore */
          }
        }
      }
    }
    el = nextEl;
  };

  const updateConfig = (next: FadeConfig) => {
    config = { ...next };
    if (!config.enabled) {
      cancel();
    }
  };

  return {
    bindElement,
    updateConfig,
    prepareFadeIn,
    fadeIn,
    fadeOut,
    pauseWithFadeOut,
    abortFade,
    cancel,
    destroy,
    isEnabled,
  };
}
