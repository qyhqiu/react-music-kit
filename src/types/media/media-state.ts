import type { BufferedRange, MediaErrorReason } from './media-basic';

/** 通用媒体层（audio/video 共用）的实时状态快照 —— 纯数据，无方法 */
export interface IMediaState<TEl extends HTMLMediaElement = HTMLMediaElement> {
  /** 原生媒体元素（用于可视化频谱、视频截图等）；元素创建前为 null */
  mediaEl: TEl | null;
  /** 媒体是否已加载到可播放状态（canplay 之后） */
  isReady: boolean;
  /** 当前绑定的媒体链接 */
  src: string;
  /** 是否处于暂停状态（!playing 的简写） */
  paused: boolean;
  /** 是否正在播放（真实物理状态） */
  playing: boolean;
  /** 当前播放进度（秒） */
  currentTime: number;
  /** 总时长（秒，直播或未加载为 0） */
  duration: number;
  /** 是否正在缓冲等待数据 */
  buffering: boolean;
  /** 已缓冲区间列表 */
  buffered: BufferedRange[];
  /** 是否已播放完毕 */
  ended: boolean;
  /** 是否为直播流 */
  isLive: boolean;
  /** 是否正在拖拽进度条 */
  seeking: boolean;
  /** 当前音量（0 ~ 1） */
  volume: number;
  /** 是否静音 */
  muted: boolean;
  /** 当前播放倍速 */
  playbackRate: number;
  /** 是否保持音调 */
  preservesPitch: boolean;
}

export type SourceType = 'auto' | 'native' | 'hls';

export interface SourceAdapterContext {
  /** 适配器声明当前源是否为直播流 */
  setLive: (live: boolean) => void;
  /** 适配器错误上报，映射为 onMediaEvent 的 error 事件 */
  emitError: (code: MediaErrorReason, message?: string) => void;
}

export interface SourceAdapterHandle {
  /** 卸载/切源时销毁 hls.js / MediaSource / 原生监听 */
  destroy?: () => void;
  /** 是否直播流 */
  isLive?: boolean;
  /** 当前直播边缘时间（秒），hls.js 可用 liveSyncPosition */
  getLiveSyncPosition?: () => number | null;
  /** 回到直播边缘，返回目标时间（秒）；返回 void 则底层回退到 seekable.end */
  seekToLiveEdge?: () => number | void;
}

export type SourceAdapter = (
  el: HTMLMediaElement,
  src: string,
  ctx: SourceAdapterContext,
) => SourceAdapterHandle | void | Promise<SourceAdapterHandle | void>;
