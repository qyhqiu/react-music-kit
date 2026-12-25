import type { FadeController } from '../../../types';

export interface FadeConfig {
  enabled: boolean;
  fadeInDuration: number;
  fadeOutDuration: number;
  switchFadeOutDuration: number;
}

export function createFadeController(
  initialConfig: FadeConfig,
): FadeController {
  let config = { ...initialConfig };
  let el: HTMLMediaElement | null = null;
  let ctx: AudioContext | null = null;
  let source: MediaElementAudioSourceNode | null = null;
  let gain: GainNode | null = null;
  let fadeToken = 0;
  let pauseToken = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const isEnabled = () =>
    config.enabled &&
    typeof window !== 'undefined' &&
    Boolean((window as any).AudioContext || (window as any).webkitAudioContext);

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const ensureContext = (): boolean => {
    if (!isEnabled()) return false;
    if (!ctx) {
      const Ctor =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return false;
      try {
        ctx = new Ctor() as AudioContext;
      } catch {
        return false;
      }
    }
    if (ctx.state === 'suspended') {
      // 必须在用户手势内调用；不 await，避免阻塞 play
      ctx.resume().catch(() => {});
    }
    return true;
  };

  const ensureGraph = (): boolean => {
    if (!el || !ensureContext() || !ctx) return false;

    if (!gain) {
      try {
        gain = ctx.createGain();
        gain.gain.value = 1;
        gain.connect(ctx.destination);
      } catch {
        gain = null;
        return false;
      }
    }

    if (!source) {
      try {
        source = ctx.createMediaElementSource(el);
        source.connect(gain);
      } catch {
        // 同一个 el 已创建 source，或跨域未配置 CORS 导致不可用
        source = null;
        return false;
      }
    }

    return true;
  };

  const rampTo = (target: number, durationMs: number): Promise<void> => {
    if (!gain || !ctx) return Promise.resolve();

    clearTimer();
    const token = ++fadeToken;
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
      gain.gain.linearRampToValueAtTime(target, now + durationSec);
    } catch {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        timer = null;
        if (token === fadeToken) {
          resolve();
        } else {
          // 被 cancel 或新 ramp 覆盖，直接结束当前 Promise，避免调用方挂起
          resolve();
        }
      }, durationMs);
    });
  };

  const prepareFadeIn = () => {
    if (!ensureGraph() || !gain || !ctx) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
    } catch {
      /* ignore */
    }
  };

  const fadeIn = (duration = config.fadeInDuration) => {
    if (!ensureGraph()) return Promise.resolve();
    return rampTo(1, duration);
  };

  const fadeOut = (duration = config.fadeOutDuration) => {
    if (!ensureGraph()) return Promise.resolve();
    return rampTo(0, duration);
  };

  const pauseWithFadeOut = (
    pause: () => void,
    duration = config.fadeOutDuration,
  ) => {
    if (!isEnabled() || !ensureGraph()) {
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

  const cancel = () => {
    pauseToken += 1;
    fadeToken += 1;
    clearTimer();

    if (gain && ctx) {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(1, now);
      } catch {
        /* ignore */
      }
    }
  };

  const destroy = () => {
    cancel();
    try {
      source?.disconnect();
    } catch {
      /* ignore */
    }
    try {
      gain?.disconnect();
    } catch {
      /* ignore */
    }
    try {
      ctx?.close();
    } catch {
      /* ignore */
    }
    source = null;
    gain = null;
    ctx = null;
    el = null;
  };

  const bindElement = (nextEl: HTMLMediaElement | null) => {
    if (el === nextEl) return;

    // 解绑旧元素
    try {
      source?.disconnect();
    } catch {
      /* ignore */
    }
    source = null;

    try {
      gain?.disconnect();
    } catch {
      /* ignore */
    }
    gain = null;

    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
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
    cancel,
    destroy,
    isEnabled,
  };
}
