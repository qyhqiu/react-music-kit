<div align="center">
  <h1 style="margin: 0; font-size: 44px; font-weight: 800; letter-spacing: -0.5px; background: linear-gradient(90deg, #1677ff 0%, #722ed1 50%, #13c2c2 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">react-music-kit</h1>
  <p style="margin: 12px auto 28px; max-width: 640px; font-size: 16px; line-height: 1.7; color: #6a737d;">基于 <b>React 19 + Zustand 5</b> 的网页音视频播放器组件库，PC / 移动端双端适配，共享同一套 Hooks 与 Store。分层提供 <code>useMedia</code> / <code>useAudio</code> / <code>useAudioPlayer</code> 与 <code>Audio</code> / <code>AudioPlayer</code>，支持直播流、频谱可视化、逐字歌词与多实例隔离。</p>
  <p>
    <a href="https://qyhqiu.github.io/react-music-kit/guide" style="display: inline-block; margin: 0 6px; padding: 10px 26px; border-radius: 999px; background: #1677ff; color: #fff; font-size: 15px; font-weight: 600; text-decoration: none;">🚀 快速上手</a>
    <a href="https://qyhqiu.github.io/react-music-kit/components/audio-player" style="display: inline-block; margin: 0 6px; padding: 10px 26px; border-radius: 999px; color: #1677ff; font-size: 15px; font-weight: 600; text-decoration: none; border:1px solid #1677ff">💻 PC 组件文档</a>
    <a href="https://qyhqiu.github.io/react-music-kit/mobiles/audio-player" style="display: inline-block; margin: 0 6px; padding: 10px 26px; border-radius: 999px;  color: #1677ff; font-size: 15px; font-weight: 600; text-decoration: none; border:1px solid #1677ff;">📱 移动端组件文档</a>
  </p>
</div>

---

> 📚 完整文档（全部使用 Demo、API 与实现原理）见 [GitHub Pages 文档站](https://qyhqiu.github.io/react-music-kit/)

## ✨ 特性

- 🖥️📱 **PC / Mobile 双端**：`react-music-kit`（PC，基于 antd）与 `react-music-kit/mobile`（基于 antd-mobile）两套 UI，共享同一套 Hooks / Store / 类型
- 🎧 **AudioPlayer**：业务级播放器，内置播放列表、四种播放模式、异步取链 `service`、音量 / 倍速、多实例隔离与可组合子组件
- 🎵 **Audio**：通用音频 UI，支持 `progress` / `controls` / `icon` 预设与 `type="none"` 自由组装
- 🪝 **Hooks**：`useAudio` / `useMedia` / `useAudioPlayer` / `useAudioGraph` / `useHistory` / 播放器 Store Hooks 可单独使用；业务行为（淡入淡出 / 均衡器 / 打断 / MediaSession / 预加载 / 网络 / 唤醒锁 / 历史阈值）按 `behaviors` 分组配置，与底层媒体配置解耦
- ⚡ **高频状态精准订阅**：`currentTime` / `buffered` / `seeking` / `buffering` 抽离到独立 store，避免整树重渲染
- 🗂 **Store**：基于 Zustand 5，按 `audioId` 多实例隔离，播放列表 / 当前歌曲 / 播放模式 / 音量本地持久化
- 🌐 **直播流适配**：自动识别直播，支持 HLS（`.m3u8`）、DVR 回看与直播边缘定位
- 🎤 **三种歌词展示**：`Lrc` 逐行、`Yrc` 逐字扫光、`KaraokeLyric` 双行 KTV 跟唱；支持手动滚动预览定位（点按 seek）、`offsetMs` 时间校准与 CSS 变量样式定制
- 🎚️ **淡入淡出**：Web Audio GainNode 播放 / 暂停 / 切歌淡入淡出（`linear` / `equal-power` 曲线），与频谱分析共存于共享音频链路；跨域不满足 CORS 时自动降级，已建图切到坏源自动重建媒体元素兜底
- 🎛️ **均衡器（EQ）**：三段快捷（低音 / 中音 / 高音）+ 任意频段参数式（可搭 5 / 6 / 10 段图形均衡器）+ 内置六套预设；挂在共享 Web Audio 链路动态插拔，增益平滑过渡无爆音
- 📡 **统一事件系统**：媒体层 `onMediaEvent`（15 种事件）→ 播放器层 `onEvent`（21 种语义事件：play / pause / ended / error / seek / songChange / modeChange / buffering / ready / autoPlayBlocked / media 等），错误 / 结束 / 事件全部收敛为单一入口
- 📶 **网络恢复与重试**：断网保持意图、联网自动续播；`loadRetry` 指数退避重试，取链服务支持 `AbortSignal` 取消
- ⏭️ **下一首预加载**：URL 预取 LRU 缓存（切歌命中免取链）+ 可选 `metadata` / `range` 媒体预取（服务端不支持 206 自动降级）
- 📊 **频谱可视化**：`useAudioGraph` + `AudioVisualizer`，7 种波形模式 Canvas 直绘；自定义主题色、`fps` 降帧省电、暂停隐藏
- 🎨 **样式开箱即用 + 主题体系**：构建产物内置编译后的 CSS 自动引入；三级 CSS 变量体系（调色板 → 语义层 → 组件层），内置暗色主题 `data-theme="dark"`，业务换肤只需覆盖语义层变量
- 🕘 **播放历史**：`useHistory` 流水记录 + 最近播放（次数 / 累计时长），`'played'` 事件自动入库，Kit无关持久化（localStorage / IndexedDB / wx / AsyncStorage 注入），按账号隔离
- 💾 **快照与进度记忆**：`getSnapshot` / `restoreSnapshot` 原子读写（列表 / 歌曲 / 模式 / 进度 / 时长 / 音量 / 倍速 / 音调 / 洗牌顺序），持久化全在业务——进度记忆、恢复上次播放、跨端同步一行接入
- 🔣 **Icon 图标**：63 个 SVG 图标，支持 `<Icon type>` 统一入口与按需导入，内置状态切换动画与文本图标
- 🧩 **Subpath Exports**：组件、Hooks、Selectors 子路径隔离导入，按需引入 Tree Shaking 友好

## 📦 安装

### 环境要求

| 依赖          | 版本      | 说明                                                      |
| ------------- | --------- | --------------------------------------------------------- |
| `react`       | `^19.3.1` | 运行时对等依赖                                            |
| `react-dom`   | `^19.3.1` | 运行时对等依赖                                            |
| `antd`        | `^6.7.4`  | PC 端组件 UI 依赖（`Slider` / `Progress` / `Popover` 等） |
| `antd-mobile` | `^5.43.0` | 可选：使用移动端组件（`react-music-kit/mobile`）时需要    |
| `hls.js`      | `^1.7.5`  | 可选：非原生 HLS 浏览器播放 `.m3u8` 直播流时使用          |

### 安装命令

```bash
npm install react-music-kit react react-dom antd
# 可选：移动端组件
npm install antd-mobile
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
  useHistory,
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

// PC 子路径（根入口默认导出 PC 组件）
import { Audio } from 'react-music-kit/pc';
import { AudioPlayer } from 'react-music-kit/pc/AudioPlayer';
import { useAudioContext, useAudioSelector } from 'react-music-kit/pc/Audio';
import type {
  PlayListProps,
  SongListItemProps,
} from 'react-music-kit/pc/AudioPlayer';

// Mobile 子路径（基于 antd-mobile）
import { Audio as MobileAudio } from 'react-music-kit/mobile';
import { AudioPlayer as MobileAudioPlayer } from 'react-music-kit/mobile/AudioPlayer';

// 图标子路径
import { Icon, PlayCircle } from 'react-music-kit/icons';
import type { IconProps, IconType } from 'react-music-kit/icons';

// 均衡器常量与快照类型（根入口导出）
import { EQ_FREQUENCIES, EQ_PRESETS } from 'react-music-kit';
import type { EqPresetName, PlayerSnapshot } from 'react-music-kit';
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
>
> 💡 不想本地跑？[在线文档站](https://qyhqiu.github.io/react-music-kit/)已包含全部 Demo 与 API 文档：[快速上手](https://qyhqiu.github.io/react-music-kit/guide) · [PC 组件](https://qyhqiu.github.io/react-music-kit/components/audio-player) · [移动端组件](https://qyhqiu.github.io/react-music-kit/mobiles/audio-player)。

## PC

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
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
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

> 更多组合示例（结合 Hooks 自定义 UI 与事件、歌词联动、频谱联动、播放列表定制、多实例全局控制等）见 [PC 组件文档](https://qyhqiu.github.io/react-music-kit/components/audio-player)。

## Mobile

### Audio

```tsx
import { Audio } from 'react-music-kit/mobile';

export default () => {
  return (
    <div>
      <p>progress 预设（播放按钮 + 进度条 + 时间）</p>
      <Audio src="https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav" />
    </div>
  );
};
```

![](./screenshot/mobile-audio.png)

### AudioPlayer：完整业务播放器

```tsx
import { AudioPlayer } from 'react-music-kit/mobile';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

// 播放地址服务：入参歌曲、出参可播放 URL；返回 null/undefined 表示无地址
const service = () => Promise.resolve(AUDIO_SRC);

const defaultPlayList = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: {
      id: 3189002,
      name: '新的心跳',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://p3.music.126.net/fkqFqMaEt0CzxYS-0NpCog==/18587244069235039.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
];

export default () => (
  <AudioPlayer
    service={service}
    defaultPlayList={defaultPlayList}
    audioId="basic-player"
  />
);
```

![](./screenshot/mobile-audio-player-1.png)
![](./screenshot/mobile-audio-player.png)

## 🎨 样式

- **开箱即用**：组件样式在构建时由 Less 编译为 CSS 并随包发布，**只需使用组件，无需单独引入样式文件**；
- **按需引入**：包已声明 `sideEffects`（仅样式文件），配合子路径导入（如 `react-music-kit/pc/AudioPlayer` / `react-music-kit/mobile/AudioPlayer`），打包工具只会保留实际用到组件的 JS 与样式，未使用的组件与样式会被 Tree Shaking 移除；
- **主题定制**：产物中保留原始 `.less` 文件（`react-music-kit/esm/**/*.less`），需要深度定制时可基于源码二次编译。

### 主题与暗色模式

所有颜色 / 圆角 / 字号已收拢为三级 CSS 变量（`--music-kit-color-*` 调色板 → `--music-kit-*` 语义层 → `--lyric-*` / `--karaoke-*` 组件层），业务换肤只需覆盖语义层，内置暗色主题挂 `data-theme="dark"` 即生效：

```tsx
// 内置暗色（挂任意根节点，可局部容器）
<html data-theme="dark">
  <AudioPlayer ... />
</html>

// 业务自定义主题：只覆盖语义层变量
// .my-theme { --music-kit-primary: #1677ff; --music-kit-bg: #fff; --music-kit-text: #1f2329; }
<div className="my-theme">
  <AudioPlayer ... />
</div>
```

背景与基础文字色由组件根节点承载——默认预设与自定义布局（children）都自动获得主题背景。

## 播放模式

| 模式     | 播放结束后的行为                                                                  |
| -------- | --------------------------------------------------------------------------------- |
| `single` | 单曲循环，自动从头重播                                                            |
| `loop`   | 下一首，末尾回到第一首                                                            |
| `order`  | 下一首；已是最后一首则停止                                                        |
| `random` | 洗牌队列（Shuffle Bag）：每轮随机顺序内每首歌各播一次，轮末自动重新洗牌开启新一轮 |

## 注意事项

- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为，通常需要页面存在用户手势；被拦截时自动回退为暂停态，业务经 `onEvent` 的 `autoPlayBlocked` 事件提示用户「点击播放继续」。
- **频谱 / 淡入淡出需要 CORS**：跨域音频必须设置 `crossOrigin="anonymous"` 且服务端返回 CORS 头；不满足时代码自动降级（无频谱 / 无淡入淡出，不影响出声），已建 Web Audio 图后切到不兼容源会自动重建媒体元素兜底，业务侧无需担心静音。
- **HLS 依赖 `hls.js`**：支持原生 HLS 的浏览器直接播放，其余通过动态 import `hls.js` 播放。
- **相同 `audioId` 单实例**：同一 `audioId` 只应挂载一个播放器实例，后挂载的会覆盖控制器注册。
- **持久化**：player store 仅持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key：`player-store_${audioId}`），刷新恢复但不自动播放。
- **历史 / 快照持久化在业务**：`useHistory` 的 storage 适配器与 `getSnapshot` / `restoreSnapshot` 的快照保存时机、存储 key、账号隔离均由业务负责，kit 只提供原子读写。

## License

MIT
