import type { IAudioPlayerProps, IAudioPlayerReturnProps } from '../../types';
import { useMedia } from '../useMedia';

/**
 * 音频播放 hook —— useMedia（通用媒体层）的 audio 特化薄壳：
 * - h5 prop 映射为 useMedia 的 useH5Tag（强制 DOM 元素模式）；
 * - mediaEl / setSrc / reload 重命名为 audioEl / setAudioSrc / reloadSource，
 *   保持历史公开 API 不变；
 * - 其余媒体逻辑（事件、切源、直播/DVR、HLS 适配器等）全部复用 useMedia。
 */
export function useAudio(props: IAudioPlayerProps): IAudioPlayerReturnProps {
  const { h5, ...mediaProps } = props;

  const media = useMedia<'audio'>({
    ...mediaProps,
    mediaType: 'audio',
    useH5Tag: h5,
  });

  const { mediaEl, setSrc, reload, ...rest } = media;

  return {
    ...rest,
    audioEl: mediaEl,
    setAudioSrc: setSrc,
    reloadSource: reload,
  };
}
