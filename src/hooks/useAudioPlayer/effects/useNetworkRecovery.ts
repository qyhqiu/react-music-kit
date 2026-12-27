import { useEffect, useRef } from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';

export interface UseNetworkRecoveryDeps {
  enabled?: boolean;
  store: PlayerStoreApi;
  /** 用于监听音频 error 事件（网络错误 / 源失效） */
  audioEl?: HTMLAudioElement | null;

  /** 断网时是否暂停播放，默认 false（保持播放意图，恢复后自动续播） */
  pauseOnOffline?: boolean;
  /** 恢复网络后是否自动刷新链接，默认 true */
  reloadOnOnline?: boolean;
  /** 音频源过期/网络错误时是否自动刷新链接续播，默认 true */
  recoverOnAudioError?: boolean;
  /** 重连防抖，默认 300ms */
  reconnectDelay?: number;
  /** 两次自动恢复的最小间隔，默认 3000ms */
  recoverCooldownMs?: number;
  /** 连续自动恢复最大次数，默认 3；播放成功后重置 */
  maxRecoverAttempts?: number;

  /** 恢复动作：重新取地址 / reloadSource 均可，返回 false 表示失败 */
  reload?: () => void | boolean | Promise<boolean>;
  setIsPlaying?: (v: boolean) => void;

  pause?: () => void;

  onOffline?: () => void;
  onOnline?: (reloaded: boolean) => void;
  onRecovering?: () => void;
}

export function useNetworkRecovery(deps: UseNetworkRecoveryDeps) {
  const { enabled = true, store, audioEl, reconnectDelay = 300 } = deps;

  const wasOfflineRef = useRef(false);
  const pausedByOfflineRef = useRef(false);
  /** 断网前是否正在播放（联网后据此恢复意图，手动暂停过的则不打扰） */
  const wasPlayingBeforeOfflineRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recoverInFlightRef = useRef(false);
  const lastRecoverAtRef = useRef(0);
  const recoveryAttemptsRef = useRef(0);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const recover = async (): Promise<boolean> => {
      const d = depsRef.current;
      const state = store.getState();

      // 只有“意图为播放中”才自动恢复；用户暂停/切歌后不打扰
      if (!state.isPlaying || !state.playList.length) return false;
      if (!d.reload) return false;
      if (recoverInFlightRef.current) return false;

      const now = Date.now();
      const cooldown = d.recoverCooldownMs ?? 3000;
      if (now - lastRecoverAtRef.current < cooldown) return false;

      const maxAttempts = d.maxRecoverAttempts ?? 3;
      if (recoveryAttemptsRef.current >= maxAttempts) {
        d.setIsPlaying?.(false);
        d.pause?.();
        return false;
      }

      recoverInFlightRef.current = true;
      lastRecoverAtRef.current = now;
      recoveryAttemptsRef.current += 1;
      d.onRecovering?.();

      try {
        const result = await d.reload();
        return result !== false;
      } catch {
        return false;
      } finally {
        recoverInFlightRef.current = false;
      }
    };

    const handleOffline = () => {
      if (wasOfflineRef.current) return;
      wasOfflineRef.current = true;
      recoveryAttemptsRef.current = 0;

      const intent = store.getState().isPlaying;
      wasPlayingBeforeOfflineRef.current = intent;
      depsRef.current.onOffline?.();

      if (depsRef.current.pauseOnOffline && intent) {
        pausedByOfflineRef.current = true;
        depsRef.current.setIsPlaying?.(false);
        depsRef.current.pause?.();
      }
    };

    const handleOnline = () => {
      if (!wasOfflineRef.current) return;
      wasOfflineRef.current = false;

      if (pausedByOfflineRef.current) {
        pausedByOfflineRef.current = false;
        depsRef.current.setIsPlaying?.(true);
      } else if (
        wasPlayingBeforeOfflineRef.current &&
        store.getState().playList.length
      ) {
        // 断网前在播放、断网期间意图可能被重试失败置为暂停：
        // 联网后恢复意图并自动续播（断网前手动暂停的不恢复）
        depsRef.current.setIsPlaying?.(true);
      }
      wasPlayingBeforeOfflineRef.current = false;

      const shouldReload =
        depsRef.current.reloadOnOnline !== false &&
        store.getState().isPlaying &&
        !!depsRef.current.reload;

      if (!shouldReload) {
        depsRef.current.onOnline?.(false);
        return;
      }

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        timerRef.current = null;
        const ok = await recover();
        depsRef.current.onOnline?.(ok);
      }, depsRef.current.reconnectDelay ?? reconnectDelay);
    };

    // 播放中链接过期 / 网络错误：MEDIA_ERR_NETWORK(2) / MEDIA_ERR_SRC_NOT_SUPPORTED(4)
    const handleAudioError = () => {
      if (depsRef.current.recoverOnAudioError === false) return;
      const el = depsRef.current.audioEl;
      const code = el?.error?.code;
      if (code !== 2 && code !== 4) return;
      if (!store.getState().isPlaying) return;

      // 延后一拍，避开 useMedia 内部的切源/重置时序
      setTimeout(() => {
        if (store.getState().isPlaying) {
          recover();
        }
      }, 0);
    };

    // 真正播放成功后重置恢复计数
    const handlePlaying = () => {
      recoveryAttemptsRef.current = 0;
      lastRecoverAtRef.current = 0;
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    audioEl?.addEventListener('error', handleAudioError);
    audioEl?.addEventListener('playing', handlePlaying);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      handleOffline();
    }

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      audioEl?.removeEventListener('error', handleAudioError);
      audioEl?.removeEventListener('playing', handlePlaying);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, store, audioEl, reconnectDelay]);
}
