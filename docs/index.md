---
title: react-music-kit
hero:
  title: react-music-kit
  description: 基于 React 19 + Zustand 5 的网页音视频播放器组件库，PC / 移动端双端适配，内置播放列表、直播 HLS/DVR、逐字歌词与频谱可视化能力
  actions:
    - text: 快速上手
      link: /guide
    - text: PC 组件文档
      link: /components/audio-player
    - text: 移动端组件文档
      link: /mobiles/audio-player
features:
  - title: PC / Mobile 双端
    emoji: 🖥️
    description: react-music-kit（PC，基于 antd）与 react-music-kit/mobile（基于 antd-mobile）两套 UI，共享同一套 Hooks / Store / 类型，按需选择
  - title: AudioPlayer
    emoji: 🎧
    description: 业务级完整播放器，内置播放列表、播放模式、取链 service、倍速/音量、多实例隔离与可组合子组件
  - title: Audio
    emoji: 🎵
    description: 通用音频 UI，支持 progress / controls / icon 预设与 type="none" 自由组装，内置高频状态精准订阅
  - title: useAudio / useMedia
    emoji: 🪝
    description: 音频与通用媒体底层 Hook，覆盖元素生命周期、事件映射、切源竞态、直播 DVR 与 HLS 适配
  - title: 逐字歌词
    emoji: 🎤
    description: Lrc 逐行滚动、Yrc 逐字扫光、KaraokeLyric 双行 KTV 舞台跟唱，一次订阅高精度时间即可驱动
  - title: 频谱可视化
    emoji: 📊
    description: useAudioGraph + AudioVisualizer，Web Audio AnalyserNode 频域采样，7 种 Canvas 波形模式零重渲染直绘
  - title: Icon 图标
    emoji: 🔣
    description: 63 个 SVG 图标，支持 <Icon type> 统一入口与按需导入，颜色继承 currentColor，内置状态切换动画与文本图标
  - title: 淡入淡出与跨域降级
    emoji: 🎚️
    description: Web Audio GainNode 播放/暂停/切歌淡入淡出，与频谱共存；CORS 不满足自动降级、已建图切坏源自动重建媒体元素，绝不静音
  - title: 均衡器（EQ）
    emoji: 🎛️
    description: 三段快捷 + 任意频段参数式 + 内置六套预设，共享 Web Audio 链路动态插拔，增益平滑无爆音
  - title: 主题与暗色模式
    emoji: 🎨
    description: 三级 CSS 变量体系（调色板/语义层/组件层），内置 data-theme="dark" 暗色主题，业务换肤只覆盖语义层变量
  - title: 播放历史与进度记忆
    emoji: 🕘
    description: useHistory 流水 + 最近播放（次数/累计时长），played 事件自动入库、Kit无关持久化；getSnapshot/restoreSnapshot 进度记忆与跨端同步
  - title: 网络恢复与预加载
    emoji: 📶
    description: 断网自动续播 + 取链指数退避重试；下一首 URL 预取 LRU 缓存与 metadata/range 媒体预取，切歌命中免取链
  - title: 统一事件系统
    emoji: 📡
    description: onMediaEvent 媒体层事件 → onEvent 播放器层事件，错误/结束/切歌/seek 全部收敛为单一入口
  - title: 状态管理层
    emoji: 🗂
    description: 意图态 / 物理态 / 高精度时间 / 控制器四层 Zustand store，按 audioId 多实例隔离并支持本地持久化
---

## 快速安装

```bash
npm install react-music-kit react react-dom antd
# 可选：移动端组件（react-music-kit/mobile）
npm install antd-mobile
# 可选：播放 HLS 直播流时需要
npm install hls.js
```

## 一分钟上手

```tsx | pure
// PC 端（根入口默认导出 PC 组件）
import { AudioPlayer } from 'react-music-kit';

const service = async () => 'https://example.com/song.mp3';

const defaultPlayList = [
  {
    id: 1,
    name: '示例歌曲',
    duration: 235505,
    album: { id: 1, name: '示例专辑' },
    artist: { id: 1, name: '示例歌手' },
  },
];

export default () => (
  <AudioPlayer
    service={service}
    defaultPlayList={defaultPlayList}
    audioId="main-player"
  />
);
```

移动端只需把导入换成 `react-music-kit/mobile`（基于 antd-mobile，API 与 PC 端一致，共享同一套 Hooks / Store）。

更多用法请阅读 [快速上手](/guide)、[PC 组件文档](/components/audio-player)、[移动端组件文档](/mobiles/audio-player) 与 [Hooks 文档](/hooks/use-audio)。
