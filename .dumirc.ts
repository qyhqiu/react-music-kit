import { defineConfig } from 'dumi';
import path from 'path';

const base = '/react-music-kit/';

export default defineConfig({
  base,
  publicPath: base,
  // 1. 修改输出目录，避免覆盖源码的 docs 文件夹
  outputPath: 'docs-dist',

  themeConfig: {
    name: 'Music-kit',
    deviceWidth: 375,
    hd: {
      rules: [{ mode: 'vw', options: [100, 750] }],
    },
    // 顶部导航 GitHub 入口（社交链接：支持 github / weibo / twitter / gitlab 等）
    socialLinks: {
      github: 'https://github.com/qyhqiu/react-music-kit',
    },
  },

  resolve: {
    entryFile: './src/index.ts',
    atomDirs: [
      { type: 'component', dir: 'src/pc/components' },
      { type: 'mobile', dir: 'src/mobile/components' },
      { type: 'shared', dir: 'src/shared/components' },
      { type: 'hook', dir: 'src/hooks' },
      { type: 'store', dir: 'src/store' },
    ],
  },

  alias: {
    // 移动端
    'react-music-kit/mobile/Audio': path.resolve(
      __dirname,
      'src/mobile/components/Audio',
    ),
    'react-music-kit/mobile/AudioPlayer': path.resolve(
      __dirname,
      'src/mobile/components/AudioPlayer',
    ),
    'react-music-kit/mobile': path.resolve(__dirname, 'src/mobile'),

    // PC
    'react-music-kit/pc/Audio': path.resolve(
      __dirname,
      'src/pc/components/Audio',
    ),
    'react-music-kit/pc/AudioPlayer': path.resolve(
      __dirname,
      'src/pc/components/AudioPlayer',
    ),
    'react-music-kit/pc': path.resolve(__dirname, 'src/pc'),

    //
    'react-music-kit/icons': path.resolve(
      __dirname,
      'src/shared/components/Icons',
    ),

    // 公共逻辑层
    'react-music-kit/hooks': path.resolve(__dirname, 'src/hooks'),
    'react-music-kit/selectors': path.resolve(__dirname, 'src/selectors'),
    'react-music-kit/store': path.resolve(__dirname, 'src/store'),

    // 默认入口 PC，放最后
    'react-music-kit': path.resolve(__dirname, 'src'),
  },

  apiParser: {},
});
