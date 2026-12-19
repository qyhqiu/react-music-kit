import type { IMediaState } from '../media';

/**
 * 底层音频的实时状态快照 —— 纯数据，无方法。
 * 与通用媒体层 IMediaState 仅元素命名差异（audioEl vs mediaEl），
 * 其余字段语义完全一致。
 */
export interface IAudioState extends Omit<
  IMediaState<HTMLAudioElement>,
  'mediaEl'
> {
  /** 原生 audio 元素（用于可视化频谱等）；元素创建前为 null */
  audioEl: HTMLAudioElement | null;
}

// 兼容旧引用：源适配器相关类型由通用媒体层统一定义，此处透传导出
export type {
  SourceAdapter,
  SourceAdapterContext,
  SourceAdapterHandle,
  SourceType,
} from '../media';
