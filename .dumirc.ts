import { defineConfig } from 'dumi';
import path from 'path';

export default defineConfig({
  // 1. 修改输出目录，避免覆盖源码的 docs 文件夹
  outputPath: 'docs-dist',

  themeConfig: {
    name: 'Music-kit',
    // 2. 配置顶部导航（可以在这里写死，也可以依赖 md 文件中的 nav 字段自动生成）
    nav: [
      { title: '指南', link: '/guide' },
      { title: '组件', link: '/components/audio' },
      { title: 'Hooks', link: '/hooks/use-audio' },
      { title: '状态管理', link: '/stores' },
    ],
  },

  resolve: {
    entryFile: './src/index.ts',
    atomDirs: [
      { type: 'component', dir: 'src/components' },
      { type: 'hook', dir: 'src/hooks' },
      { type: 'store', dir: 'src/store' },
    ],
  },
  alias: {
    'react-music-kit/Audio': path.resolve(__dirname, 'src/components/Audio'),
    'react-music-kit/AudioPlayer': path.resolve(
      __dirname,
      'src/components/AudioPlayer',
    ),
    'react-music-kit/Icon': path.resolve(__dirname, 'src/components/Icon'),
    'react-music-kit/hooks': path.resolve(__dirname, 'src/hooks'),
    'react-music-kit/selectors': path.resolve(__dirname, 'src/selectors'),
    'react-music-kit/store': path.resolve(__dirname, 'src/store'),
    'react-music-kit': path.resolve(__dirname, 'src'),
  },
  apiParser: {},
});
