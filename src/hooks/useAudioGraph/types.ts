export type SpectrumFrame = {
  /** 频率数据数组 (0-255) */
  frequency: Uint8Array;
  /** 波形时间域数据数组 (0-255) */
  waveform: Uint8Array;
  /** 全局平均音量 (0-1) */
  level: number;
  /** 峰值音量 (0-1)，带缓慢回落效果 */
  peak: number;
  /** 低频能量 (0-1) 约 20-250Hz */
  bass: number;
  /** 中频能量 (0-1) 约 250-4000Hz */
  mid: number;
  /** 高频能量 (0-1) 约 4000-20000Hz */
  treble: number;
};

export type SpectrumOptions = {
  /** FFT 大小，必须是 2 的幂（32 - 32768） */
  fftSize?: number;
  /** 平滑因子 0-1，越接近 1 越平滑 */
  smoothing?: number;
  /** 两次回调之间的最小间隔（ms），用于限制最大帧率 */
  minInterval?: number;
  /** 音频暂停时是否停止分析并释放 RAF */
  pauseWhenPaused?: boolean;
  /** 是否获取波形数据（关闭可减少计算量） */
  enableWaveform?: boolean;
  /** 如果不传 onFrame，内部通过 setState 返回数据，建议在这里控制降级渲染帧率，防止卡死 */
  stateUpdateInterval?: number;
  /** 峰值衰减速度，默认 0.95 (越小衰减越快) */
  peakDecay?: number;
  /** 页面不可见时是否暂停分析，节省 CPU/电量 */
  pauseWhenHidden?: boolean;
  /** 频谱灵敏度下限，默认 -90 (dB) */
  minDecibels?: number;
  /** 频谱灵敏度上限，默认 -10 (dB) */
  maxDecibels?: number;
  /**
   * 推荐在此回调中直接操作 Canvas/DOM。
   * 传入此回调后，内部的 setState 将不会触发（避免 60fps 的 React 重渲染）。
   */
  onFrame?: (frame: SpectrumFrame) => void;
};

export type SpectrumResult = {
  /** 降级模式下的当前帧数据 */
  frame: SpectrumFrame;
  /** 底层分析节点实例 */
  analyser: AnalyserNode | null;
  /** 错误信息 */
  error: string | null;
  /** 音频上下文状态：running / suspended / closed */
  contextState: AudioContextState;
  /** 是否已经成功完成初始化（节点已连接） */
  isInitialized: boolean;
  /** RAF 循环是否正在运行（暂停/后台时会为 false） */
  isActive: boolean;
  /** 手动唤醒音频上下文（必须在用户手势中调用，如点击事件） */
  resume: () => Promise<void>;
};

export const EMPTY_FRAME: SpectrumFrame = {
  frequency: new Uint8Array(0),
  waveform: new Uint8Array(0),
  level: 0,
  peak: 0,
  bass: 0,
  mid: 0,
  treble: 0,
};
