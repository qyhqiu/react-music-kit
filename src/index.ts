export { Audio } from './components/Audio';
export { AudioPlayer } from './components/AudioPlayer';
export { AudioVisualizer } from './components/AudioVisualizer';
export { Icon } from './components/Icon';
export { KaraokeLyric } from './components/KaraokeLyric';
export { Lrc } from './components/Lrc';
export { Yrc } from './components/Yrc';

export * from './types';

export type {
  AudioContextValue,
  AudioProps,
  AudioStoreState,
  AudioType,
} from './components/Audio';
export type {
  AudioPlayerProps,
  PlayListProps,
  SongListItemProps,
} from './components/AudioPlayer';
export type {
  AudioVisualizerMode,
  AudioVisualizerProps,
} from './components/AudioVisualizer';
export type { DynamicIconProps, IconProps, IconType } from './components/Icon';
export type { KaraokeLyricProps } from './components/KaraokeLyric';
export type { LrcProps } from './components/Lrc';
export type { YrcProps } from './components/Yrc';

import './styles/variables.less';
