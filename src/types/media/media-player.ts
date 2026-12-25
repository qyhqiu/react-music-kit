import type { RefObject } from 'react';

import type { IMediaActions } from './media-actions';
import type { BufferedRange } from './media-basic';
import type { IMediaConfig } from './media-config';
import type { FadeController } from './media-fade';
import type { IMediaState, SourceAdapter, SourceType } from './media-state';

/** 媒体元素类型 */
export type MediaType = 'audio' | 'video';

/** 媒体元素类型 → 对应的具体 DOM 元素类型 */
export type MediaElementOf<T extends MediaType> = T extends 'audio'
  ? HTMLAudioElement
  : HTMLVideoElement;

/** 通用媒体层入参 = 配置 + 源策略 + 挂载 */
export interface IMediaPlayerProps extends IMediaConfig {
  sourceType?: SourceType; // 默认 "auto"
  sourceAdapter?: SourceAdapter; // 自定义源适配器（优先于 sourceType）
  liveEdgeThreshold?: number; // 距直播边缘多少秒内算 atLiveEdge，默认 5
  /**
   * 元素挂载容器（HTMLElement 或 RefObject，运行期读取 ref.current）：
   * - 传入时元素挂载（或迁移）到该容器，业务可用 div 容器控制位置与宽高，
   *   多实例可各自指定独立容器；
   * - 不传时 audio 保持历史行为（H5 模式挂 body / 其余离屏），
   *   video 默认离屏不挂载，业务可自行通过返回的 mediaEl 挂载。
   */
  container?: HTMLElement | null | RefObject<HTMLElement | null>;
}

/** useMedia hook 入参 */
export interface IUseMediaOptions<
  T extends MediaType = MediaType,
> extends IMediaPlayerProps {
  /** 要创建的媒体元素类型（audio / video） */
  mediaType: T;
  /**
   * 是否强制用 document.createElement + appendChild 创建元素：
   * - video 恒为 true（video 没有 new Video() 构造器）；
   * - audio 默认 false（优先 new Audio()），传 true 等价于原 useAudio 的 h5 模式。
   */
  useH5Tag?: boolean;
}

/** 通用媒体层返回值 = 状态 + 操作 */
export interface IMediaPlayerReturnProps<
  TEl extends HTMLMediaElement = HTMLMediaElement,
>
  extends IMediaState<TEl>, IMediaActions {
  seekable: BufferedRange[];
  isAtLiveEdge: boolean;
  canSeek: boolean;
  seekToLiveEdge: (autoPlay?: boolean) => boolean;
  reload: (autoPlay?: boolean) => boolean;
  /** 立即暂停（不淡出），供切源/错误/系统打断/重载使用 */
  pauseImmediate: () => void;
  internalRefs: {
    isSwitchingSrcRef: RefObject<boolean>;
    /** 底层淡入淡出控制器，供上层 useLoadSong 切歌淡出使用 */
    fadeController?: FadeController;
  };
}
