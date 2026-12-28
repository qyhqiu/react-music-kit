import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_FRAME,
  SpectrumFrame,
  SpectrumOptions,
  SpectrumResult,
} from './types';
import {
  getAudioContext,
  getOrCreateSource,
  hasWebAudioGraph,
  isWebAudioAllowed,
  isWebAudioSupported,
  normalizeFft,
} from './webAudio';

export function useAudioGraph(
  /** 任意媒体元素（audio 或 video），均可作为 Web Audio 源 */
  mediaEl: HTMLMediaElement | null,
  options: SpectrumOptions = {},
): SpectrumResult {
  const {
    fftSize = 256,
    smoothing = 0.8,
    minDecibels = -90,
    maxDecibels = -10,
    onFrame,
    // 以下行为参数通过 optionsRef 动态读取，不进入主 Effect 依赖，防止重建节点
    minInterval = 0,
    pauseWhenPaused = true,
    enableWaveform = true,
    stateUpdateInterval = 100,
    peakDecay = 0.95,
    pauseWhenHidden = true,
  } = options;

  const [frame, setFrame] = useState<SpectrumFrame>(EMPTY_FRAME);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 降级后资源就绪（或补上 crossOrigin）时递增，触发核心 Effect 重试初始化
  const [retryToken, setRetryToken] = useState(0);

  // 状态反馈
  const [contextState, setContextState] =
    useState<AudioContextState>('suspended');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isActive, setIsActive] = useState(false);

  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  // 集中管理行为控制参数，避免改变配置导致 useEffect 重建 AudioNode
  const optionsRef = useRef({
    minInterval,
    pauseWhenPaused,
    enableWaveform,
    stateUpdateInterval,
    peakDecay,
    pauseWhenHidden,
  });
  useEffect(() => {
    optionsRef.current = {
      minInterval,
      pauseWhenPaused,
      enableWaveform,
      stateUpdateInterval,
      peakDecay,
      pauseWhenHidden,
    };
  }, [
    minInterval,
    pauseWhenPaused,
    enableWaveform,
    stateUpdateInterval,
    peakDecay,
    pauseWhenHidden,
  ]);

  const rafRef = useRef(0);
  const lastTickRef = useRef(0);
  const lastStateUpdateRef = useRef(0);
  const peakRef = useRef(0);

  // 复用内存，避免高频 GC
  const buffersRef = useRef({
    frequency: new Uint8Array(0),
    waveform: new Uint8Array(0),
  });

  // 复用 frame 对象，避免每帧创建一个新字面量
  const frameDataRef = useRef<SpectrumFrame>({ ...EMPTY_FRAME });

  // 手动恢复 AudioContext (用于绕过浏览器自动播放策略)
  const resume = useCallback(async () => {
    if (!hasWebAudioGraph(mediaEl) && !isWebAudioAllowed(mediaEl)) return;
    const ctx = getAudioContext();
    // 兼容极老版本没有 resume 方法的环境
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        await ctx.resume();
      } catch (e) {
        console.warn('音频上下文恢复失败', e);
      }
    }
  }, [mediaEl]);

  // 核心 Effect：仅仅依赖 mediaEl 与重试计数，彻底杜绝调参引起的断流
  useEffect(() => {
    if (!mediaEl) {
      setAnalyser(null);
      setIsInitialized(false);
      setIsActive(false);
      // 避免不必要的重渲染
      setFrame((prev) => (prev === EMPTY_FRAME ? prev : EMPTY_FRAME));
      return;
    }

    if (!isWebAudioSupported()) {
      setError('当前环境不支持 Web Audio API');
      return;
    }

    // 跨域且未设置 crossOrigin，或 src 尚未就绪：不创建图，静默降级为无频谱，
    // 避免 MediaElementSource 输出静音（元素仍走原生输出，可正常播放）
    if (!isWebAudioAllowed(mediaEl)) {
      setAnalyser(null);
      setIsInitialized(false);
      setIsActive(false);
      setError(null);
      setFrame((prev) => (prev === EMPTY_FRAME ? prev : EMPTY_FRAME));

      // src 稍后才设置、或之后补上 crossOrigin 时会重新加载并触发 loadedmetadata，
      // 此时再判断一次；允许接入则递增 retryToken 触发本 Effect 重跑
      const retry = () => {
        if (isWebAudioAllowed(mediaEl)) {
          setRetryToken((n) => n + 1);
        }
      };
      mediaEl.addEventListener('loadedmetadata', retry);
      return () => mediaEl.removeEventListener('loadedmetadata', retry);
    }

    const ctx = getAudioContext();
    if (!ctx) {
      setError('当前环境不支持 Web Audio API');
      return;
    }

    setContextState(ctx.state);
    const handleCtxStateChange = () => setContextState(ctx.state);

    const safeCtx = ctx as any;
    const hasAddEventListener = typeof safeCtx.addEventListener === 'function';

    if (hasAddEventListener) {
      ctx.addEventListener('statechange', handleCtxStateChange);
    } else {
      safeCtx.onstatechange = handleCtxStateChange;
    }

    let source: MediaElementAudioSourceNode;
    let localAnalyser: AnalyserNode;

    try {
      const createdSource = getOrCreateSource(mediaEl);
      if (!createdSource) {
        // 跨域已在前面拦截，这里通常是元素已被其他 AudioContext 占用或创建失败
        throw new Error(
          '无法为媒体元素创建 Web Audio source（元素已被其他上下文占用或创建失败）',
        );
      }
      source = createdSource;
      localAnalyser = ctx.createAnalyser();

      // 初始配置，后续通过独立的 effect 动态修改，避免断流卡顿
      localAnalyser.fftSize = normalizeFft(fftSize);
      localAnalyser.smoothingTimeConstant = Math.min(1, Math.max(0, smoothing));
      localAnalyser.minDecibels = minDecibels;
      localAnalyser.maxDecibels = maxDecibels;

      source.connect(localAnalyser);
      setIsInitialized(true);
      setError(null);
    } catch (e: any) {
      console.error('[useAudioGraph] Init error:', e);
      // 常见跨域错误提示
      if (e?.name === 'SecurityError' || e?.message?.includes('cross-origin')) {
        setError("音频跨域受限，请为 media 标签设置 crossOrigin='anonymous'");
      } else {
        setError(e?.message ?? String(e));
      }

      if (hasAddEventListener) {
        ctx.removeEventListener('statechange', handleCtxStateChange);
      } else {
        safeCtx.onstatechange = null;
      }
      return;
    }

    setAnalyser(localAnalyser);

    let stopped = false;
    const hasOnFrame = () => typeof onFrameRef.current === 'function';

    const tick = (now: number) => {
      if (stopped) return;

      // 从 ref 读取最新配置，实现零重建调参
      const { minInterval, enableWaveform, stateUpdateInterval, peakDecay } =
        optionsRef.current;

      // minInterval 控制最大帧率
      if (minInterval > 0 && now - lastTickRef.current < minInterval) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      lastTickRef.current = now;

      const freqLen = localAnalyser.frequencyBinCount;
      const waveLen = localAnalyser.fftSize;

      // 由于 fftSize 可能会动态变化，每次 tick 检查数组长度
      if (buffersRef.current.frequency.length !== freqLen) {
        buffersRef.current.frequency = new Uint8Array(freqLen);
      }
      if (enableWaveform && buffersRef.current.waveform.length !== waveLen) {
        buffersRef.current.waveform = new Uint8Array(waveLen);
      }

      const frequency = buffersRef.current.frequency;
      const waveform = buffersRef.current.waveform;

      localAnalyser.getByteFrequencyData(frequency);
      if (enableWaveform) localAnalyser.getByteTimeDomainData(waveform);

      // 计算基础数据
      let sum = 0,
        bassSum = 0,
        midSum = 0,
        trebleSum = 0;
      const bassEnd = Math.floor(freqLen * 0.1); // 约 0-250Hz
      const midEnd = Math.floor(freqLen * 0.5); // 约 250-4000Hz

      for (let i = 0; i < freqLen; i++) {
        const val = frequency[i];
        sum += val;
        if (i < bassEnd) bassSum += val;
        else if (i < midEnd) midSum += val;
        else trebleSum += val;
      }

      const level = freqLen > 0 ? sum / freqLen / 255 : 0;
      const bass = bassEnd > 0 ? bassSum / bassEnd / 255 : 0;
      const mid = midEnd - bassEnd > 0 ? midSum / (midEnd - bassEnd) / 255 : 0;
      const treble =
        freqLen - midEnd > 0 ? trebleSum / (freqLen - midEnd) / 255 : 0;

      // 峰值计算 (带回落)
      if (level > peakRef.current) peakRef.current = level;
      else peakRef.current *= peakDecay;

      // 复用 frame 对象内存
      const f = frameDataRef.current;
      f.frequency = frequency;
      f.waveform = enableWaveform ? waveform : EMPTY_FRAME.waveform;
      f.level = level;
      f.peak = peakRef.current;
      f.bass = bass;
      f.mid = mid;
      f.treble = treble;

      if (hasOnFrame()) {
        // 零拷贝抛给外部 Canvas 渲染，避免 React 重渲染
        onFrameRef.current!(f);
      } else if (now - lastStateUpdateRef.current >= stateUpdateInterval) {
        lastStateUpdateRef.current = now;
        // 降级路径：必须 slice 拷贝，否则 React 无法感知变化
        setFrame({
          ...f,
          frequency: frequency.slice(),
          waveform: enableWaveform ? waveform.slice() : EMPTY_FRAME.waveform,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const start = () => {
      if (stopped) return;
      // 在 play 事件或外部交互时尝试唤醒
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
      setIsActive(true);
    };

    const stop = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      setIsActive(false);
    };

    const onPlay = () => start();
    const onPause = () => {
      if (optionsRef.current.pauseWhenPaused) {
        stop();
        if (!hasOnFrame()) {
          setFrame((prev) => (prev === EMPTY_FRAME ? prev : EMPTY_FRAME));
        }
        peakRef.current = 0;
      }
    };

    // 页面隐藏时暂停，节省性能
    const onVisibilityChange = () => {
      if (
        optionsRef.current.pauseWhenHidden &&
        document.visibilityState === 'hidden'
      ) {
        stop();
      } else if (!mediaEl.paused) {
        start();
      }
    };

    mediaEl.addEventListener('play', onPlay);
    mediaEl.addEventListener('pause', onPause);
    mediaEl.addEventListener('ended', onPause);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // 初始状态判断
    if (!mediaEl.paused) start();
    else if (!optionsRef.current.pauseWhenPaused) start();

    return () => {
      stopped = true;
      stop();

      // 统一使用兼容性写法清理监听
      if (hasAddEventListener) {
        ctx.removeEventListener('statechange', handleCtxStateChange);
      } else {
        safeCtx.onstatechange = null;
      }

      mediaEl.removeEventListener('play', onPlay);
      mediaEl.removeEventListener('pause', onPause);
      mediaEl.removeEventListener('ended', onPause);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      try {
        source.disconnect(localAnalyser);
        localAnalyser.disconnect();
      } catch {}
    };
    // 仅依赖 mediaEl 与重试计数（options 通过 ref 读取）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaEl, retryToken]);

  // === 动态同步配置（不重建 AudioNode，无破音卡顿） ===

  useEffect(() => {
    if (analyser) analyser.fftSize = normalizeFft(fftSize);
  }, [analyser, fftSize]);

  useEffect(() => {
    if (analyser)
      analyser.smoothingTimeConstant = Math.min(1, Math.max(0, smoothing));
  }, [analyser, smoothing]);

  useEffect(() => {
    if (analyser) {
      analyser.minDecibels = minDecibels;
      analyser.maxDecibels = maxDecibels;
    }
  }, [analyser, minDecibels, maxDecibels]);

  return {
    frame,
    analyser,
    error,
    contextState,
    isInitialized,
    isActive,
    resume,
  };
}

export type { SpectrumFrame, SpectrumOptions, SpectrumResult } from './types';
