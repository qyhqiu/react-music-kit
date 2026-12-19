/** 通用媒体层（audio/video 共用）的操作方法 */
export interface IMediaActions {
  /** 播放（返回 Promise，可 await / catch 拦截浏览器自动播放策略） */
  play: () => Promise<void>;
  /** 暂停 */
  pause: () => void;
  /** 切换播放/暂停 */
  togglePlay: () => void;
  /** 跳转到指定位置（秒） */
  seek: (time: number) => void;
  /** 快速跳转（部分浏览器原生支持 fastSeek） */
  fastSeek: (time: number) => void;
  /** 切换媒体源（第二参数控制是否自动播放） */
  setSrc: (nextSrc: string, autoPlayOpt?: boolean) => void;
  /** 设置音量（0 ~ 1） */
  setVolume: (v: number) => void;
  /** 设置播放倍速 */
  setPlaybackRate: (rate: number) => void;
  /** 设置是否保持音调 */
  setPreservesPitch: (v: boolean) => void;
  /** 静音 */
  mute: () => void;
  /** 取消静音 */
  unmute: () => void;
  /** 切换静音状态 */
  toggleMute: () => void;
}
