import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react';

import type { PlayerStoreApi } from '../../../store/player/core';
import type {
  PlayerReadyCtx,
  PlayerSnapshot,
  RestoreSnapshotOptions,
  SongItem,
} from '../../../types';

/** 待恢复的播放进度（isReady 后由恢复 effect seek 到该位置） */
export type PendingResume = { songId: number; time: number };

type SnapshotDeps = {
  playerStore: PlayerStoreApi;
  audioEl: HTMLAudioElement | null;
  isReady: boolean;
  isLive: boolean;
  currentSong: SongItem | null;
  /** 底层 seek（pending 恢复 effect 用） */
  seek: (t: number) => void;
  /** 业务 onSeek（同歌已就绪直接恢复用：seek + ensurePlaying + seek 事件） */
  onSeek: (seconds: number) => void;
  /** 时间 store 写入（暂停态 seek 无 rAF，手动同步让进度条立即展示） */
  setCurrentTimeBySeconds: (seconds: number) => void;
  /** store 层音量（持久化用户设置） */
  setStoreVolume: (v: number) => void;
  clearPlaylist: () => void;
  replacePlaylist: (songs: SongItem[], keepCurrent?: boolean) => void;
  setCurrentPlayingSongId: (id: number | null) => void;
  /** 物理层 API（ref 转发：业务长期持有收到的函数，内部永远读最新实现） */
  setVolume: (v: number) => void;
  mute: () => void;
  unmute: () => void;
  setPlaybackRate: (r: number) => void;
  setPreservesPitch: (v: boolean) => void;
  /** physical store 批量写（duration 兜底预写用） */
  batchUpdate: (partial: { duration?: number }) => void;
  /** 续播走完整校验链（没歌不播 / 无资源拦截 / canPlay 校验） */
  ensurePlaying: () => void;
  onReady?: (ctx: PlayerReadyCtx) => void;
};

export type SnapshotApi = {
  getSnapshot: () => PlayerSnapshot;
  restoreSnapshot: (
    snapshot: Partial<PlayerSnapshot>,
    opts?: RestoreSnapshotOptions,
  ) => void;
  /**
   * 待恢复进度引用：供网络恢复（写入）、音频打断（忽略暂停）、
   * 卸载清理（复位）等上层逻辑共用
   */
  pendingResumeRef: RefObject<PendingResume | null>;
};

type UseSnapshotConfig = {
  audioId: string;
  /** 播放器 autoPlay prop：恢复快照是否尝试续播（「seek 即播放」语义） */
  autoPlay: boolean;
};

/**
 * 快照读写（getSnapshot / restoreSnapshot）+ 进度恢复（pendingResume）：
 * - getSnapshot：原子导出列表/歌曲/模式/进度/音量/静音/倍速/洗牌顺序
 * - restoreSnapshot：Partial 合并恢复；进度挂 pending 等 isReady 后 seek
 *   （网络慢也正确恢复）；续播由播放器 autoPlay prop 决定（ensurePlaying
 *   校验链）——被浏览器策略拦截的检测在 useMedia 底层（autoPlayBlocked）
 * - onReady：挂载后回调转发 { audioId, getSnapshot, restoreSnapshot }，
 *   audioId 变化重新触发；StrictMode 双挂载会触发两次（恢复操作幂等）
 */
export function useSnapshot(
  config: UseSnapshotConfig,
  deps: SnapshotDeps,
): SnapshotApi {
  const {
    playerStore,
    audioEl,
    isReady,
    isLive,
    currentSong,
    seek,
    onSeek,
    setCurrentTimeBySeconds,
    setStoreVolume,
    clearPlaylist,
    replacePlaylist,
    setCurrentPlayingSongId,
    setVolume,
    mute,
    unmute,
    setPlaybackRate,
    setPreservesPitch,
    batchUpdate,
    ensurePlaying,
    onReady,
  } = deps;
  const { audioId, autoPlay = false } = config;

  const pendingResumeRef = useRef<PendingResume | null>(null);

  // 用 ref 持有最新音频 API / audioEl / isReady：getSnapshot / restoreSnapshot
  // 引用稳定（onReady 转发后业务可长期持有，内部永远读最新值）
  const audioApiRef = useRef({
    setVolume,
    mute,
    unmute,
    setPlaybackRate,
    setPreservesPitch,
  });
  const audioElRef = useRef(audioEl);
  const isReadyRef = useRef(isReady);
  useLayoutEffect(() => {
    audioApiRef.current = {
      setVolume,
      mute,
      unmute,
      setPlaybackRate,
      setPreservesPitch,
    };
    isReadyRef.current = isReady;
    audioElRef.current = audioEl;
  });

  const getSnapshot = useCallback((): PlayerSnapshot => {
    const state = playerStore.getState();
    const el = audioElRef.current;
    return {
      playList: state.playList,
      currentSongId: state.currentPlayingSongId,
      playMode: state.playMode,
      currentTime: el?.currentTime ?? 0,
      duration: el?.duration ?? 0,
      volume: el?.volume ?? state.volume,
      muted: el?.muted ?? false,
      playbackRate: el?.playbackRate ?? 1,
      preservesPitch: el?.preservesPitch ?? true,
      shuffleOrder: state.shuffleOrder,
      shuffleIndex: state.shuffleIndex,
    };
  }, [playerStore]);

  const restoreSnapshot = useCallback(
    (snapshot: Partial<PlayerSnapshot>, opts?: RestoreSnapshotOptions) => {
      const { restoreTime = true } = opts ?? {};
      const { setVolume, mute, unmute, setPlaybackRate } = audioApiRef.current;

      // 1. 列表替换
      if (snapshot.playList) {
        clearPlaylist();
        replacePlaylist(snapshot.playList, true);
      }
      // 2. 定位歌曲
      if (snapshot.currentSongId !== undefined) {
        setCurrentPlayingSongId(snapshot.currentSongId);
      }
      // 3. 播放模式 + 洗牌恢复
      if (snapshot.playMode !== undefined) {
        const state = playerStore.getState();
        state.setPlayMode(snapshot.playMode);
        if (snapshot.playMode === 'random' && snapshot.shuffleOrder) {
          state.restoreShuffle(
            snapshot.shuffleOrder,
            snapshot.shuffleIndex ?? -1,
          );
        }
      }
      // 4. 进度恢复：restoreTime 满足即恢复（与「seek 即播放」对齐，
      // 不再依赖播放开关——恢复快照本身就是「回到上次播放」）
      if (
        restoreTime &&
        snapshot.currentTime !== undefined &&
        snapshot.currentTime > 0 &&
        snapshot.currentSongId !== undefined &&
        snapshot.currentSongId !== null
      ) {
        const isSameSong =
          playerStore.getState().currentPlayingSongId ===
          snapshot.currentSongId;
        if (isSameSong && isReadyRef.current) {
          // 同歌已就绪：直接 seek，不依赖恢复 effect；
          // 暂停态无 rAF，手动同步时间 store 让进度条立即展示快照时间
          onSeek(snapshot.currentTime);
          setCurrentTimeBySeconds(snapshot.currentTime);
        } else {
          // 切歌/未就绪：挂 pending，等 isReady 后由恢复 effect seek
          //（不能在此处要求 isReadyRef——挂载期恢复时音频必然未就绪，
          // 这正是 pending 机制存在的意义）
          pendingResumeRef.current = {
            songId: snapshot.currentSongId,
            time: snapshot.currentTime,
          };
        }
      }
      // 5. 音量 / 静音 / 倍速
      if (snapshot.volume !== undefined) {
        setStoreVolume(snapshot.volume);
        setVolume(snapshot.volume);
      }
      if (snapshot.muted !== undefined) {
        if (snapshot.muted) mute();
        else unmute();
      }
      if (snapshot.playbackRate !== undefined) {
        setPlaybackRate(snapshot.playbackRate);
      }
      if (snapshot.preservesPitch !== undefined) {
        setPreservesPitch(snapshot.preservesPitch);
      }
      // 5.4 时长兜底：网络差时音频 duration 尚未读取（physical 为 0），
      // 预写入快照时长让进度条缓冲比 / 时间展示立即可用——
      // 音频真实时长到达后由 useBatchStateSync 自然覆盖
      if (snapshot.duration !== undefined && snapshot.duration > 0) {
        batchUpdate({ duration: snapshot.duration });
      }
      // 5.5 续播：恢复快照 = 定位播放位置（「seek 即播放」语义），
      // 由播放器 autoPlay prop 决定，走 ensurePlaying 完整校验链
      //（没歌不播 / 无资源拦截 / canPlay 校验）。被浏览器策略拦截的
      // 检测在 useMedia 底层（NotAllowedError → 媒体事件 autoPlayBlocked）：
      // 上层 onMediaEvent 回退意图 + 转发业务事件
      if (autoPlay) {
        ensurePlaying();
      }
    },
    [
      autoPlay,
      onSeek,
      setCurrentTimeBySeconds,
      setStoreVolume,
      clearPlaylist,
      replacePlaylist,
      setCurrentPlayingSongId,
      playerStore,
      ensurePlaying,
    ],
  );

  // 切歌后清理不属于当前歌曲的待恢复进度
  useEffect(() => {
    const pending = pendingResumeRef.current;
    if (!pending) return;
    // 用 store 最新 currentPlayingSongId（restoreSnapshot 已同步写入）
    const latestId = playerStore.getState().currentPlayingSongId;
    if (pending.songId !== latestId) {
      pendingResumeRef.current = null;
    }
  }, [currentSong?.id, playerStore]);

  // 新源就绪后：回到记录的位置，之后由 useIntentAlign 按当前意图恢复播放
  useEffect(() => {
    const pending = pendingResumeRef.current;
    if (!pending) return;
    if (currentSong?.id !== pending.songId) {
      pendingResumeRef.current = null;
      return;
    }
    if (!isReady) return;
    if (isLive) {
      pendingResumeRef.current = null;
      return;
    }

    if (pending.time > 0) {
      seek(pending.time);
      // 暂停态 seek 无 rAF 同步，手动写时间 store 让进度条展示快照时间
      setCurrentTimeBySeconds(pending.time);
    }
    pendingResumeRef.current = null;
  }, [isReady, currentSong?.id, isLive, seek, setCurrentTimeBySeconds]);

  // 快照操作就绪回调：挂载后触发；audioId 变化重新触发。
  // onReady 走 ref 持有最新回调；effect 依赖稳定引用，实际只在挂载 / audioId 变化时执行。
  // 注意：StrictMode 开发环境下会触发两次（effect 双挂载），回调内初始化请保证幂等；
  // restoreSnapshot 本身幂等，读存储 + 恢复重复执行无副作用。
  const onReadyRef = useRef(onReady);
  useLayoutEffect(() => {
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    onReadyRef.current?.({
      audioId,
      getSnapshot,
      restoreSnapshot,
    });
  }, [audioId, getSnapshot, restoreSnapshot]);

  return { getSnapshot, restoreSnapshot, pendingResumeRef };
}
