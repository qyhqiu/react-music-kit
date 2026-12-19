import { useEffect } from 'react';
import type { LatestMediaProps } from '../utils/applyProps';
import { clamp01, normalizeRate } from '../utils/media';
import { applyPreservesPitch } from '../utils/pitch';
import { resolvePreload } from '../utils/preload';

export type PropSyncDeps = {
  getEl: () => HTMLMediaElement | null;
  latestPropsRef: React.RefObject<LatestMediaProps>;
  setPreservesPitchState: (v: boolean) => void;
  autoPlay: boolean;
  loop: boolean;
  preload: 'none' | 'metadata' | 'auto';
  volume: number;
  muted: boolean;
  playbackRate: number;
  preservesPitch: boolean;
};

export function usePropSync(deps: PropSyncDeps) {
  const {
    getEl,
    latestPropsRef,
    setPreservesPitchState,
    autoPlay,
    loop,
    preload,
    volume,
    muted,
    playbackRate,
    preservesPitch,
  } = deps;

  // 每个 prop 独立 effect，只更新对应字段，避免互相覆盖命令式 API 的写入
  useEffect(() => {
    latestPropsRef.current.volume = clamp01(volume);
    const el = getEl();
    if (el) el.volume = clamp01(volume);
  }, [volume, getEl, latestPropsRef]);

  useEffect(() => {
    latestPropsRef.current.muted = muted;
    const el = getEl();
    if (el && el.muted !== muted) el.muted = muted;
  }, [muted, getEl, latestPropsRef]);

  useEffect(() => {
    const next = normalizeRate(playbackRate);
    latestPropsRef.current.playbackRate = next;
    const el = getEl();
    if (!el) return;
    el.defaultPlaybackRate = next;
    if (el.playbackRate !== next) el.playbackRate = next;
  }, [playbackRate, getEl, latestPropsRef]);

  useEffect(() => {
    latestPropsRef.current.preservesPitch = preservesPitch;
    const el = getEl();
    if (el) applyPreservesPitch(el, preservesPitch);
    setPreservesPitchState(preservesPitch);
  }, [preservesPitch, getEl, latestPropsRef, setPreservesPitchState]);

  // autoPlay 不再设 el.autoplay（避免与代码推动双写），仅由内部逻辑使用
  useEffect(() => {
    const el = getEl();
    if (el) el.loop = loop;
  }, [loop, getEl]);

  // preload 动态同步，必须用 resolvePreload 而非直接用 preload，语义与初始化一致
  useEffect(() => {
    const el = getEl();
    if (el) el.preload = resolvePreload(preload, autoPlay);
  }, [preload, autoPlay, getEl]);
}
