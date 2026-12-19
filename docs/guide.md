---
title: 快速上手
order: 1
---

# 快速上手

`react-music-kit` 是基于 **React 19 + Zustand 5** 的网页音视频播放器组件库，提供从底层媒体 Hook、业务播放器 Hook 到开箱即用播放器 UI 的完整能力，并内置直播流（HLS/DVR）、频谱可视化与 LRC / YRC / KTV 逐字歌词。

## 安装

```bash
npm install react-music-kit
```

同时安装运行时所需的对等依赖（peerDependencies）：

```bash
npm install react react-dom antd
# 可选：非原生 HLS 浏览器播放 .m3u8 时需要
npm install hls.js
```

| 依赖        | 版本      | 说明                                             |
| ----------- | --------- | ------------------------------------------------ |
| `react`     | `^19.3.1` | 运行时对等依赖                                   |
| `react-dom` | `^19.3.1` | 运行时对等依赖                                   |
| `antd`      | `^6.7.4`  | 组件内置 `Slider` / `Progress` / `Popover` 等 UI |
| `hls.js`    | `^1.7.5`  | 可选：播放 HLS 直播流时使用（动态加载）          |

## 子路径导出

库提供主入口与子路径导出，支持按需引入：

```tsx | pure
// 主入口：组件与类型
import {
  Audio,
  AudioPlayer,
  AudioVisualizer,
  Lrc,
  Yrc,
  KaraokeLyric,
} from 'react-music-kit';

// Hooks 子路径
import {
  useAudio,
  useAudioPlayer,
  useMedia,
  useAudioGraph,
  usePlayerStore,
  usePlayerPhysicalStore,
  usePlaybackTimeStore,
  usePlayerActions,
} from 'react-music-kit/hooks';

// Selectors 子路径
import {
  selectPlaying,
  selectIsReady,
  selectDuration,
  selectPlaybackRate,
  selectAudioEl,
  selectBuffering,
  selectBuffered,
  selectEnded,
  selectIsLive,
  selectSeeking,
  selectMuted,
  selectPreservesPitch,
  selectBufferedEnd,
  selectBufferedPercent,
  selectHasBuffered,
  selectIsPlaying,
  selectPlayList,
  selectPlayMode,
  selectCurrentPlayingSongId,
  selectVolume,
  selectCurrentSong,
  selectPlaybackTimeMs,
  selectPlaybackTimeSeconds,
} from 'react-music-kit/selectors';

// 组件专属子路径
import { useAudioContext, useAudioSelector } from 'react-music-kit/Audio';
import type {
  PlayListProps,
  SongListItemProps,
} from 'react-music-kit/AudioPlayer';
import { Icon, PlayCircle } from 'react-music-kit/Icon';
import type { IconProps, IconType } from 'react-music-kit/Icon';
```

## 样式

- **开箱即用**：组件样式在构建时由 Less 编译为 CSS 并随包发布，**只需使用组件，无需单独引入样式文件**；
- **按需引入**：包已声明 `sideEffects`（仅样式文件），配合子路径导入（如 `react-music-kit/AudioPlayer`），打包工具只会保留实际用到组件的 JS 与样式，未使用的组件与样式会被 Tree Shaking 移除；
- **主题定制**：产物中保留原始 `.less` 文件（`react-music-kit/esm/**/*.less`），需要深度定制时可基于源码二次编译。

## 快速开始

### AudioPlayer：完整业务播放器

传入 `service`（播放地址服务）与 `defaultPlayList` 即可得到完整播放器（封面 / 歌曲信息 / 进度 / 播放控制 / 模式 / 列表 / 倍速 / 音量）：

```tsx | pure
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

传入 `children` 即可完全自定义布局，子组件挂在 `AudioPlayer.*` 上，并可用配套 Hooks 订阅状态与操作。

### Audio：通用音频 UI

只需播放单个音源时使用 `Audio`，无需播放列表与全局 store：

```tsx | pure
import { Audio } from 'react-music-kit';

export default () => (
  <Audio src="https://example.com/song.mp3" type="controls" />
);
```

### Hooks：自定义播放器

```tsx | pure
import { useAudio, usePlaybackTimeStore } from 'react-music-kit/hooks';
import { selectPlaybackTimeMs } from 'react-music-kit/selectors';

export function useMyAudio() {
  const audio = useAudio({
    src: 'https://example.com/song.mp3',
    crossOrigin: 'anonymous',
  });
  return audio;
}
```

## 架构分层

```text
┌─────────────────────────── UI 层 ───────────────────────────┐
│   Audio（通用音频 UI）     AudioPlayer（业务播放器 UI）       │
│   AudioVisualizer（频谱）  Lrc / Yrc / KaraokeLyric（歌词）  │
└──────────┬───────────────────────────────┬──────────────────┘
           ▼                               ▼
   useAudio（音频特化）            useAudioPlayer（业务编排）
           │                               │
           ▼                               ▼
   useMedia（通用媒体层）           Zustand Store（player / physical / time / controller）
```

- **`useMedia`**：通用媒体层，负责媒体元素创建、事件映射、props 同步、切源、直播 / DVR、HLS 适配器与命令式操作。
- **`useAudio`**：`useMedia` 的 audio 特化薄壳，提供 `h5` 标签模式与 `audioEl` / `setAudioSrc` / `reloadSource` 命名。
- **`Audio`**：`useAudio` 的通用 UI 封装，支持预设与子组件自由组装。
- **`useAudioPlayer`**：在 `useAudio` 之上编排播放列表、播放模式、地址解析、播完接播、意图对账与时间同步。
- **`AudioPlayer`**：`useAudioPlayer` 的业务 UI 实现，支持默认控制栏与可组合子组件。
- **Store**：意图态（持久化）+ 物理态（非持久化）+ 高精度时间 + 控制器注册中心，按 `audioId` 多实例隔离。

## 核心概念

### 意图态 / 物理态分离

- **意图态**：用户「想」怎样，如 `isPlaying`、`playMode`、`currentPlayingSongId`、`playList`、`volume`。UI 业务逻辑只写这一层，store 内部绝不直接调用 `audio.play()`。
- **物理态**：音频「真实」怎样，如 `playing`、`duration`、`isReady`、`buffering`、`buffered`、`ended`、`isLive`、`seeking`、`muted`、`playbackRate`。由 `useAudioPlayer` 监听媒体事件后单向写回独立非持久化 store。

### 多实例（audioId）

`useAudioPlayer` / `AudioPlayer` 支持 `audioId`：

- player store、physical store、time store、控制器注册表、持久化 key 均以 `audioId` 为键，实例间完全隔离；
- 默认 id 为 `__default__`；相同 `audioId` 只应挂载一个播放器实例；
- 跨组件控制指定实例：`usePlayerActions('audioId')`、`usePlayerStore(selector, 'audioId')` 等。

### 播放模式

| 模式     | 播放结束后的行为           |
| -------- | -------------------------- |
| `single` | 单曲循环，自动从头重播     |
| `loop`   | 下一首，末尾回到第一首     |
| `order`  | 下一首；已是最后一首则停止 |
| `random` | 随机下一首（避开当前歌曲） |

### 歌词与频谱

- 歌词组件均为纯展示组件，接收 `currentTimeMs` 与歌词原文；时间通常来自 `usePlaybackTimeStore(selectPlaybackTimeMs)`。
- 频谱分析需要媒体元素设置 `crossOrigin="anonymous"` 且资源服务器返回 CORS 头；在 `AudioPlayer` 上传 `crossOrigin="anonymous"` 后，从 `usePlayerPhysicalStore(selectAudioEl)` 取元素传给 `AudioVisualizer`。

## 注意事项

- **自动播放策略**：浏览器通常需要用户手势后才能有声播放；`autoPlay` 为尽力而为。
- **HLS**：`.m3u8` 会自动走 HLS 适配器；支持原生 HLS 的浏览器直接播放，其余依赖 `hls.js`。
- **持久化**：player store 持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key：`player-store_${audioId}`），刷新恢复但不自动播放。
- **SSR**：媒体元素与浏览器 API 调用均在客户端副作用中执行，服务端渲染安全。

## 相关链接

- [组件文档](/components/audio-player)
- [Hooks 文档](/hooks/use-audio)
- [状态管理](/stores)
- [GitHub 仓库](https://github.com/qyhqiu/react-music-kit)
