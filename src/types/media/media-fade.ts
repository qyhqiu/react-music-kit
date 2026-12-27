/** 淡入淡出配置 */
export interface MediaFadeConfig {
  /** 是否启用淡入淡出，默认 false */
  enableFade?: boolean;
  /** 播放淡入时长（ms），默认 200 */
  fadeInDuration?: number;
  /** 暂停淡出时长（ms），默认 150 */
  fadeOutDuration?: number;
  /** 切歌淡出时长（ms），默认 80 */
  switchFadeOutDuration?: number;
}

/** 底层淡入淡出控制器（内部使用） */
export interface FadeController {
  bindElement: (el: HTMLMediaElement | null) => void;
  updateConfig: (config: {
    enabled: boolean;
    fadeInDuration: number;
    fadeOutDuration: number;
    switchFadeOutDuration: number;
  }) => void;
  /** play 前调用：设置 gain=0 并 resume AudioContext */
  prepareFadeIn: () => void;
  fadeIn: (duration?: number) => Promise<void>;
  fadeOut: (duration?: number) => Promise<void>;
  pauseWithFadeOut: (pause: () => void, duration?: number) => Promise<void>;
  /** 取消淡出、恢复 gain=1（用于强制暂停/切源/再次播放） */
  cancel: () => void;
  destroy: () => void;
  isEnabled: () => boolean;
}
