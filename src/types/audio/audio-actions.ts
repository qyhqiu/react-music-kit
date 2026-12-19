import type { IMediaActions } from '../media';

/** 底层音频的操作方法 —— 与通用媒体层一致，仅 setSrc 命名为 setAudioSrc */
export interface IAudioActions extends Omit<IMediaActions, 'setSrc'> {
  /** 切换音源（第二参数控制是否自动播放） */
  setAudioSrc: (nextSrc: string, autoPlayOpt?: boolean) => void;
}
