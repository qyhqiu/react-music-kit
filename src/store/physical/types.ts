import type { BufferedRange } from '../../types';

/**
 * 物理态（Physical）—— 音频元素"真实"状态。
 * 由 useAudioPlayer 监听 Audio 事件后单向写入，UI 展示"真实在播"以此为准。
 *
 * 与 player store 分离的原因：
 * 物理态随媒体事件高频变化（progress / waiting / playing / seeking…），
 * 而 player store 挂了 persist（每次 set 都会序列化落盘）；
 * 拆分后物理态走独立的非持久化 store（与 time store 同构），
 * 高频写回不再触发任何 localStorage 序列化开销。
 *
 * 注意：volume 不在此处——音量是持久化的用户设置，保留在 player store。
 */
export interface PhysicalState {
  /** 底层真实的 audio DOM 实例（供频谱分析等底层需求使用） */
  audioEl: HTMLAudioElement | null;

  playing: boolean;
  duration: number;
  playbackRate: number;
  isReady: boolean;

  buffering: boolean;
  buffered: BufferedRange[];
  ended: boolean;
  isLive: boolean;
  seeking: boolean;
  muted: boolean;
  preservesPitch: boolean;
}

/**
 * 物理态同步通道（内部专用）。
 * 由 useAudioPlayer 调用（useBatchStateSync / useFullPhysicalSync），
 * 业务层不应直接写入（意图态请用 player store 的 IntentActions）。
 */
export interface PhysicalActions {
  /** 批量写入物理态：只写真正变化的字段，全部相等时跳过通知（订阅者不重渲染） */
  batchUpdate: (payload: Partial<PhysicalState>) => void;
  /** 卸载清理：复位全部物理态（清除死 audioEl 引用与「假播放中」快照） */
  reset: () => void;
}

/** 物理态 store 完整类型 */
export type PlayerPhysicalStore = PhysicalState & PhysicalActions;
