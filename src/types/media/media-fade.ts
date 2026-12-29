/** 淡入淡出渐变曲线 */
export type FadeCurve = 'linear' | 'equal-power';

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
  /**
   * 渐变曲线，默认 'linear'：
   * - 'linear'：线性插值（gain 匀速变化）
   * - 'equal-power'：等功率曲线（sin² 插值），听感更平滑（淡入快起缓收、淡出缓起快收）
   */
  curve?: FadeCurve;
}

/** 底层淡入淡出控制器（内部使用） */
export interface FadeController {
  bindElement: (el: HTMLMediaElement | null) => void;
  updateConfig: (config: {
    enabled: boolean;
    fadeInDuration: number;
    fadeOutDuration: number;
    switchFadeOutDuration: number;
    curve: FadeCurve;
  }) => void;
  /** play 前调用：设置 gain=0 并 resume AudioContext */
  prepareFadeIn: () => void;
  fadeIn: (duration?: number) => Promise<void>;
  fadeOut: (duration?: number) => Promise<void>;
  pauseWithFadeOut: (pause: () => void, duration?: number) => Promise<void>;
  /**
   * 中断进行中的淡入淡出（作废 token + 清 timer），不改变 gain 值。
   * 暂停 / 切源链路用：元素去咔哒尾巴仍在输出时调用安全
   */
  abortFade: () => void;
  /** 中断淡入淡出并恢复 gain=1（仅在确认元素已无声时调用：play 失败兜底 / 关闭淡入淡出） */
  cancel: () => void;
  destroy: () => void;
  isEnabled: () => boolean;
}
