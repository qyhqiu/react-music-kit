import type { IMediaPlayerProps, IMediaPlayerReturnProps } from '../media';
import type { IAudioActions } from './audio-actions';
import type { IAudioConfig } from './audio-config';
import type { IAudioState } from './audio-state';

/**
 * 底层音频播放器入参 = 通用媒体配置（含 sourceType / sourceAdapter / liveEdgeThreshold）
 * + h5 标签模式开关
 */
export interface IAudioPlayerProps
  extends Omit<IMediaPlayerProps, 'container'>, IAudioConfig {}

/**
 * 底层音频播放器返回值 = 状态 + 操作。
 * 与 useMedia 返回值仅命名差异：mediaEl → audioEl、setSrc → setAudioSrc、reload → reloadSource。
 */
export interface IAudioPlayerReturnProps
  extends
    Omit<
      IMediaPlayerReturnProps<HTMLAudioElement>,
      'mediaEl' | 'setSrc' | 'reload'
    >,
    IAudioState,
    IAudioActions {
  reloadSource: (autoPlay?: boolean) => boolean;
}
