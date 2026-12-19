import { defineConfig } from 'father';

export default defineConfig({
  // more father config: https://github.com/umijs/father/blob/master/docs/config.md
  esm: {
    output: 'esm',
    // demo 文件仅用于 dumi 文档演示，不随组件库产物发布
    ignores: ['**/demo/**'],
  },
});
