export * from './pc';
export * from './shared';
export * from './types';

// 图标子路径（react-music-kit/icons）的根入口兼容导出
export { Icon } from './shared/components/Icons';
export type {
  DynamicIconProps,
  IconProps,
  IconType,
} from './shared/components/Icons';

import './styles/variables.less';
