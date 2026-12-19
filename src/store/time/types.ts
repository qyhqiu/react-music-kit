/** 高精度播放时间状态（纯数据） */
export interface PlaybackTimeState {
  /** 高精度播放时间（毫秒）。专供逐字歌词、高精度进度条使用 */
  currentTimeMs: number;
}

/** 高精度播放时间动作（纯函数） */
export interface PlaybackTimeActions {
  /** 按秒设置（入参秒，内部转毫秒存储） */
  setCurrentTimeBySeconds: (seconds: number) => void;
  /** 按毫秒设置（入参毫秒，直接存储） */
  setCurrentTimeByMs: (ms: number) => void;
  /** 重置为 0（切歌、停止时调用） */
  reset: () => void;
}

/** 高精度播放时间完整类型 */
export type PlaybackTimeStore = PlaybackTimeState & PlaybackTimeActions;
