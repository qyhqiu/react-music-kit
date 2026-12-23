import { defineConfig } from 'father';
import path from 'path';

export default defineConfig({
  // more father config: https://github.com/umijs/father/blob/master/docs/config.md
  esm: {
    output: 'esm',
    // demo 文件仅用于 dumi 文档演示，不随组件库产物发布
    ignores: ['**/demo/**'],

    // alias 配置，接管所有子路径别名
    alias: {
      'react-music-kit/pc/Audio': path.resolve(
        __dirname,
        'src/pc/components/Audio',
      ),
      'react-music-kit/pc/AudioPlayer': path.resolve(
        __dirname,
        'src/pc/components/AudioPlayer',
      ),
      'react-music-kit/pc': path.resolve(__dirname, 'src/pc'),

      'react-music-kit/mobile/Audio': path.resolve(
        __dirname,
        'src/mobile/components/Audio',
      ),
      'react-music-kit/mobile/AudioPlayer': path.resolve(
        __dirname,
        'src/mobile/components/AudioPlayer',
      ),
      'react-music-kit/mobile': path.resolve(__dirname, 'src/mobile'),

      'react-music-kit/icons': path.resolve(
        __dirname,
        'src/shared/components/Icons',
      ),
      'react-music-kit/hooks': path.resolve(__dirname, 'src/hooks'),
      'react-music-kit/selectors': path.resolve(__dirname, 'src/selectors'),
      // 根入口放最后
      'react-music-kit': path.resolve(__dirname, 'src'),
    },
    dts: {
      // 建议开启，一旦 d.ts 生成失败会明确报错，方便排查
      failOnError: true,
    },
  },
});
