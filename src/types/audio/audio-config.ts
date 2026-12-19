import type { IMediaConfig } from '../media';

/** 底层音频的可配置项 —— 通用媒体配置 + audio 特化项，纯配置，无状态 */
export interface IAudioConfig extends IMediaConfig {
  /** 是否使用 H5 原生 <audio> 标签模式（内部自动创建） */
  h5?: boolean;
}
