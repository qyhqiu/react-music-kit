# react-music-kit

基于 **React 19 + Zustand 5** 的网页音视频播放器组件库。内置「通用媒体层 `useMedia` → 特化 Hook `useAudio` / `useAudioPlayer` → 通用 UI `Audio` → 业务播放器 UI `AudioPlayer`」多层播放器体系，支持直播流（HLS / DVR）、封面频谱可视化、LRC / YRC / KTV 逐字歌词与多实例隔离。

> 📚 完整文档（全部使用 Demo、API 与实现原理）见 [GitHub 仓库](https://github.com/qyhqiu/react-music-kit)，文档入口见文末 [文档](#-文档) 一节。

## ✨ 特性

- 🎧 **AudioPlayer**：业务级播放器，内置播放列表、四种播放模式、异步取链 `service`、音量 / 倍速、多实例隔离与可组合子组件
- 🎵 **Audio**：通用音频 UI，支持 `progress` / `controls` / `icon` 预设与 `type="none"` 自由组装
- 🪝 **Hooks**：`useAudio` / `useMedia` / `useAudioPlayer` / `useAudioGraph` / 播放器 Store Hooks 可单独使用
- ⚡ **高频状态精准订阅**：`currentTime` / `buffered` / `seeking` / `buffering` 抽离到独立 store，避免整树重渲染
- 🗂 **Store**：基于 Zustand 5，按 `audioId` 多实例隔离，播放列表 / 当前歌曲 / 播放模式 / 音量本地持久化
- 🌐 **直播流适配**：自动识别直播，支持 HLS（`.m3u8`）、DVR 回看与直播边缘定位
- 🎤 **三种歌词展示**：`Lrc` 逐行、`Yrc` 逐字扫光、`KaraokeLyric` 双行 KTV 跟唱
- 📊 **频谱可视化**：`useAudioGraph` + `AudioVisualizer`，7 种波形模式 Canvas 直绘
- 🎨 **样式开箱即用**：构建产物内置编译后的 CSS，组件 JS 自动引入，无需手动引入样式
- 🔣 **Icon 图标**：40 个 SVG 图标，支持 `<Icon type>` 统一入口与按需导入
- 🧩 **Subpath Exports**：组件、Hooks、Selectors 子路径隔离导入，按需引入 Tree Shaking 友好

## 📦 安装

### 环境要求

| 依赖        | 版本      | 说明                                             |
| ----------- | --------- | ------------------------------------------------ |
| `react`     | `^19.3.1` | 运行时对等依赖                                   |
| `react-dom` | `^19.3.1` | 运行时对等依赖                                   |
| `antd`      | `^6.7.4`  | 组件内置 `Slider` / `Progress` / `Popover` 等 UI |
| `hls.js`    | `^1.7.5`  | 可选：非原生 HLS 浏览器播放 `.m3u8` 直播流时使用 |

### 安装命令

```bash
npm install react-music-kit react react-dom antd
# 可选：HLS 直播流支持
npm install hls.js
```

### 子路径导出

```ts
// 主入口：组件与类型
import {
  Audio,
  AudioPlayer,
  AudioVisualizer,
  KaraokeLyric,
  Lrc,
  Yrc,
} from 'react-music-kit';

// Hooks 子路径
import {
  useAudio,
  useAudioGraph,
  useAudioPlayer,
  useMedia,
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from 'react-music-kit/hooks';

// Selectors 子路径
import {
  selectAudioEl,
  selectBufferedPercent,
  selectCurrentSong,
  selectDuration,
  selectPlaybackTimeMs,
  selectPlaybackTimeSeconds,
  selectPlaying,
  selectPlayList,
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

## 🚀 快速开始

### 本地开发

克隆仓库、安装依赖并启动本地开发服务，在线体验全部组件 Demo 与文档：

```bash
# 克隆仓库
git clone https://github.com/qyhqiu/react-music-kit.git
cd react-music-kit

# 安装依赖
npm install

# 启动本地开发（dumi dev，默认 http://localhost:8000）
npm run dev
```

> 本地开发基于 [dumi](https://dumi.umijs.org/) 启动文档站点，可在线调试组件 Demo；构建组件产物使用 `npm run build`，构建文档站点使用 `npm run docs:build`。

### AudioPlayer：完整业务播放器

传入 `service`（播放地址服务）与 `defaultPlayList` 即可得到完整播放器（封面 / 歌曲信息 / 进度 / 播放控制 / 模式 / 列表 / 倍速 / 音量），样式自动生效、无需单独引入：

```tsx
import { AudioPlayer } from 'react-music-kit';
import type { PlayUrlService, SongItem } from 'react-music-kit';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

const defaultPlayList: SongItem[] = [
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: { id: 35093341, name: '光年之外' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

export default function App() {
  return (
    <AudioPlayer
      service={service}
      defaultPlayList={defaultPlayList}
      audioId="main-player"
    />
  );
}
```

![](./screenshot/audio-player-default.png)

### Audio：单个音源

```tsx
import { Audio } from 'react-music-kit';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* 默认 progress 预设：播放 + 进度 + 时间 + 静音 */}
      <Audio src={AUDIO_SRC} />

      {/* controls 完整控制栏：播放 + 进度 + 时间 + 音量 + 倍速 */}
      <Audio src={AUDIO_SRC} type="controls" />

      {/* 自由组装子组件 */}
      <Audio src={AUDIO_SRC} type="none">
        <Audio.PlayButton />
        <Audio.ProgressBar />
        <Audio.TimeDisplay />
        <Audio.PlaybackRateControl />
      </Audio>
    </div>
  );
}
```

![](./screenshot/audio.png)

### Hooks：自定义播放器

```tsx
import {
  useAudioPlayer,
  usePlayerPhysicalStore,
  usePlayerStore,
} from 'react-music-kit/hooks';
import { selectCurrentSong, selectPlaying } from 'react-music-kit/selectors';
import type { PlayUrlService, SongItem } from 'react-music-kit';

const service: PlayUrlService = async () =>
  'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const defaultPlayList: SongItem[] = [
  {
    id: 1,
    name: '示例歌曲',
    duration: 235505,
    album: { id: 1, name: '示例专辑' },
    artist: { id: 1, name: '示例歌手' },
  },
];

function MyPlayer() {
  // 操作：一次性取全部播放 / 列表操作
  const { onTogglePlay, playNext, playPrev, onSeek } = useAudioPlayer({
    service,
    defaultPlayList,
    audioId: 'my-player',
  });
  // 状态：从 store 按 audioId 订阅
  const currentSong = usePlayerStore(selectCurrentSong, 'my-player');
  const playing = usePlayerPhysicalStore(selectPlaying, 'my-player');

  return (
    <div>
      <p>
        {currentSong?.name ?? '未播放'} · {playing ? '播放中' : '已暂停'}
      </p>
      <button onClick={playPrev}>上一首</button>
      <button onClick={onTogglePlay}>播放 / 暂停</button>
      <button onClick={playNext}>下一首</button>
      <button onClick={() => onSeek(60)}>跳到 60s</button>
    </div>
  );
}

export default MyPlayer;
```

> 更多组合示例（结合 Hooks 自定义 UI 与事件、歌词联动、频谱联动、播放列表定制、多实例全局控制等）见 [AudioPlayer 组件文档](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/AudioPlayer/README.md)。

## 🎨 样式

- **开箱即用**：组件样式在构建时由 Less 编译为 CSS 并随包发布，**只需使用组件，无需单独引入样式文件**；
- **按需引入**：包已声明 `sideEffects`（仅样式文件），配合子路径导入（如 `react-music-kit/AudioPlayer`），打包工具只会保留实际用到组件的 JS 与样式，未使用的组件与样式会被 Tree Shaking 移除；
- **主题定制**：产物中保留原始 `.less` 文件（`react-music-kit/esm/**/*.less`），需要深度定制时可基于源码二次编译。

## 📖 文档

完整的 API、全部使用 Demo 与实现原理见仓库内各模块文档：

| 模块                                                    | 文档                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 快速上手（安装 / 架构 / 核心概念 / 样式）               | [docs/guide.md](https://github.com/qyhqiu/react-music-kit/blob/main/docs/guide.md)                                                                                                                                                                                                            |
| AudioPlayer 播放器（含全部组合 Demo 与子组件 API）      | [src/components/AudioPlayer/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/AudioPlayer/README.md)                                                                                                                                                              |
| Audio 音频组件                                          | [src/components/Audio/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/Audio/README.md)                                                                                                                                                                          |
| Icon 图标                                               | [src/components/Icon/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/Icon/README.md)                                                                                                                                                                            |
| AudioVisualizer 频谱可视化                              | [src/components/AudioVisualizer/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/AudioVisualizer/README.md)                                                                                                                                                      |
| Lrc / Yrc / KaraokeLyric 歌词组件                       | [Lrc](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/Lrc/README.md) · [Yrc](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/Yrc/README.md) · [KaraokeLyric](https://github.com/qyhqiu/react-music-kit/blob/main/src/components/KaraokeLyric/README.md) |
| useAudio / useMedia 底层媒体 Hook                       | [useAudio](https://github.com/qyhqiu/react-music-kit/blob/main/src/hooks/useAudio/README.md) · [useMedia](https://github.com/qyhqiu/react-music-kit/blob/main/src/hooks/useMedia/README.md)                                                                                                   |
| useAudioPlayer 业务播放器 Hook                          | [src/hooks/useAudioPlayer/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/hooks/useAudioPlayer/README.md)                                                                                                                                                                  |
| useAudioGraph 频谱分析 Hook                             | [src/hooks/useAudioGraph/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/hooks/useAudioGraph/README.md)                                                                                                                                                                    |
| Store 状态管理（player / physical / time / controller） | [src/store/README.md](https://github.com/qyhqiu/react-music-kit/blob/main/src/store/README.md)                                                                                                                                                                                                |

## 播放模式

| 模式     | 播放结束后的行为           |
| -------- | -------------------------- |
| `single` | 单曲循环，自动从头重播     |
| `loop`   | 下一首，末尾回到第一首     |
| `order`  | 下一首；已是最后一首则停止 |
| `random` | 随机下一首（避开当前歌曲） |

## 注意事项

- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为，通常需要页面存在用户手势；被拦截时降级为暂停态。
- **频谱分析需要 CORS**：媒体元素必须设置 `crossOrigin="anonymous"` 且资源服务器返回 CORS 头。
- **HLS 依赖 `hls.js`**：支持原生 HLS 的浏览器直接播放，其余通过动态 import `hls.js` 播放。
- **相同 `audioId` 单实例**：同一 `audioId` 只应挂载一个播放器实例，后挂载的会覆盖控制器注册。
- **持久化**：player store 仅持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key：`player-store_${audioId}`），刷新恢复但不自动播放。

## License

MIT
