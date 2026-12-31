---
title: 快速上手
order: 1
---

# 快速上手

`react-music-kit` 是基于 **React 19 + Zustand 5** 的网页音视频播放器组件库，**PC / 移动端双端适配**：

- **PC 端**：根入口 `react-music-kit`（UI 基于 `antd`），子路径 `react-music-kit/pc`；
- **移动端**：子路径 `react-music-kit/mobile`（UI 基于 `antd-mobile`），与 PC 端 API 一致、共享同一套 Hooks / Store / 类型；

并提供从底层媒体 Hook、业务播放器 Hook 到开箱即用播放器 UI 的完整能力，内置直播流（HLS/DVR）、频谱可视化与 LRC / YRC / KTV 逐字歌词。

## 安装

```bash
npm install react-music-kit
```

同时安装运行时所需的对等依赖（peerDependencies）：

```bash
npm install react react-dom antd
# 可选：使用移动端组件（react-music-kit/mobile）时需要
npm install antd-mobile
# 可选：非原生 HLS 浏览器播放 .m3u8 时需要
npm install hls.js
```

| 依赖          | 版本      | 说明                                                      |
| ------------- | --------- | --------------------------------------------------------- |
| `react`       | `^19.3.1` | 运行时对等依赖                                            |
| `react-dom`   | `^19.3.1` | 运行时对等依赖                                            |
| `antd`        | `^6.7.4`  | PC 端组件 UI 依赖（`Slider` / `Progress` / `Popover` 等） |
| `antd-mobile` | `^5.43.0` | 可选：移动端组件 UI 依赖                                  |
| `hls.js`      | `^1.7.5`  | 可选：播放 HLS 直播流时使用（动态加载）                   |

## 子路径导出

库提供主入口与子路径导出，支持按需引入：

```tsx | pure
// 主入口：PC 组件 + 公共组件 + 类型
import {
  Audio,
  AudioPlayer,
  AudioVisualizer,
  KaraokeLyric,
  Lrc,
  Yrc,
} from 'react-music-kit';

// PC 子路径
import { Audio as PcAudio } from 'react-music-kit/pc';
import { AudioPlayer as PcAudioPlayer } from 'react-music-kit/pc/AudioPlayer';
import { useAudioContext, useAudioSelector } from 'react-music-kit/pc/Audio';
import type {
  PlayListProps,
  SongListItemProps,
} from 'react-music-kit/pc/AudioPlayer';

// Mobile 子路径
import { Audio as MobileAudio } from 'react-music-kit/mobile';
import { AudioPlayer as MobileAudioPlayer } from 'react-music-kit/mobile/AudioPlayer';
import { useAudioContext } from 'react-music-kit/mobile/Audio';

// 图标子路径
import { Icon, PlayCircle } from 'react-music-kit/icons';
import type { IconProps, IconType } from 'react-music-kit/icons';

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
  selectCurrentSong,
  selectPlayList,
  selectPlaying,
  selectDuration,
  selectAudioEl,
  selectBufferedPercent,
  selectPlaybackTimeMs,
  selectPlaybackTimeSeconds,
} from 'react-music-kit/selectors';
```

## 样式

- **开箱即用**：组件样式在构建时由 Less 编译为 CSS 并随包发布，**只需使用组件，无需单独引入样式文件**；
- **按需引入**：包已声明 `sideEffects`（仅样式文件），配合子路径导入（如 `react-music-kit/pc/AudioPlayer` / `react-music-kit/mobile/AudioPlayer`），打包工具只会保留实际用到组件的 JS 与样式，未使用的组件与样式会被 Tree Shaking 移除；
- **主题定制**：产物中保留原始 `.less` 文件（`react-music-kit/esm/**/*.less`），需要深度定制时可基于源码二次编译。

## 快速开始

### PC：AudioPlayer 完整业务播放器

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

### PC：Audio 通用音频 UI

只需播放单个音源时使用 `Audio`，无需播放列表与全局 store：

```tsx | pure
import { Audio } from 'react-music-kit';

export default () => (
  <Audio src="https://example.com/song.mp3" type="controls" />
);
```

### Mobile：移动端播放器

移动端组件基于 `antd-mobile`，API 与 PC 端一致，导入换成 `react-music-kit/mobile`：

```tsx | pure
import { AudioPlayer } from 'react-music-kit/mobile';

const service = async () => 'https://example.com/song.mp3';

export default () => (
  <AudioPlayer
    service={service}
    defaultPlayList={[
      {
        id: 1,
        name: '示例歌曲',
        duration: 235505,
        album: { id: 1, name: '示例专辑' },
        artist: { id: 1, name: '示例歌手' },
      },
    ]}
    audioId="mobile-player"
  />
);
```

> 移动端 `AudioPlayer` 内置进度条 + 分栏时间 + 上一首/播放/下一首 + 模式 + 播放列表（`antd-mobile` Popup 底部弹层）+ 底部安全区适配；移动端 `Audio` 提供 `progress` / `icon` 预设与 `PlayButton` / `ProgressBar` / `TimeDisplay`（`split` 分栏）/ `MuteButton` 子组件。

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
│  PC：Audio / AudioPlayer（antd）    Mobile：Audio / AudioPlayer（antd-mobile） │
│  shared：Lrc / Yrc / KaraokeLyric（歌词）· AudioVisualizer（频谱）· Icons（图标）│
└──────────┬───────────────────────────────┬──────────────────┘
           ▼                               ▼
   useAudio（音频特化）            useAudioPlayer（业务编排）
           │                               │
           ▼                               ▼
   useMedia（通用媒体层）           Zustand Store（player / physical / time / controller）
```

- **`useMedia`**：通用媒体层，负责媒体元素创建、事件映射、props 同步、切源、直播 / DVR、HLS 适配器与命令式操作。
- **`useAudio`**：`useMedia` 的 audio 特化薄壳，提供 `h5` 标签模式与 `audioEl` / `setAudioSrc` / `reloadSource` 命名。
- **`Audio` / `AudioPlayer`**：双端 UI 封装——PC 端基于 `antd`（根入口 / `react-music-kit/pc`），移动端基于 `antd-mobile`（`react-music-kit/mobile`）；两端共享同一套 Hooks / Store / 类型。
- **`useAudioPlayer`**：在 `useAudio` 之上编排播放列表、播放模式、地址解析、播完接播、意图对账与时间同步。
- **Store**：意图态（持久化）+ 物理态（非持久化）+ 高精度时间 + 控制器注册中心，按 `audioId` 多实例隔离。
- **shared**：公共组件（歌词 / 频谱 / 图标）与共享内部实现（进度条 / 音量 / 倍速 / 列表滚动），供双端复用。

## 核心概念

### 意图态 / 物理态分离

- **意图态**：用户「想」怎样，如 `isPlaying`、`playMode`、`currentPlayingSongId`、`playList`、`volume`。UI 业务逻辑只写这一层，store 内部绝不直接调用 `audio.play()`。
- **物理态**：音频「真实」怎样，如 `playing`、`duration`、`isReady`、`buffering`、`buffered`、`ended`、`isLive`、`seeking`、`muted`、`playbackRate`。由 `useAudioPlayer` 监听媒体事件后单向写回独立非持久化 store。

### 多实例（audioId）

`useAudioPlayer` / `AudioPlayer` 支持 `audioId`：

- player store、physical store、time store、控制器注册表、持久化 key 均以 `audioId` 为键，实例间完全隔离；
- 默认 id 为 `__default__`；相同 `audioId` 只应挂载一个播放器实例；
- 跨组件控制指定实例：`usePlayerActions('audioId')`、`usePlayerStore(selector, 'audioId')` 等；
- PC 与移动端组件共用同一套 store，指定相同 `audioId` 即可互通。

### 播放模式

| 模式     | 播放结束后的行为                                                                  |
| -------- | --------------------------------------------------------------------------------- |
| `single` | 单曲循环，自动从头重播                                                            |
| `loop`   | 下一首，末尾回到第一首                                                            |
| `order`  | 下一首；已是最后一首则停止                                                        |
| `random` | 洗牌队列（Shuffle Bag）：每轮随机顺序内每首歌各播一次，轮末自动重新洗牌开启新一轮 |

### 事件系统

事件统一收敛为单一入口，从底层到业务层逐层映射：

- **媒体层 `onMediaEvent`**：`useMedia` / `useAudio` 的全部底层事件（16 种：播放 / 暂停 / 结束 / 错误 / 缓冲 / 直播状态 / 源变化等）；
- **播放器层 `onEvent`**：`useAudioPlayer` 统一生命周期事件（`play` / `pause` / `ended` / `error` / `seek` / `songChange` / `modeChange` / `played` / `loading` / `retry` / `loaded`），快捷回调（`onPlay` / `onPause` / `onEnded` / `onSeek` 等）内部同样触发 `onEvent`；
- **语义化媒体事件**：`buffering` / `bufferingEnd` / `ready` / `seeking` / `seeked` / `rateChange` / `volumeChange` / `durationChange` 已提升为顶层事件，业务无需解析 `media` 包装（`media` 仅兜底 emptied / srcchange 等低频原始事件）；
- **错误分类**：`error` 事件携带 `code` + `category`（`network` / `source` / `decode` / `aborted` / `unknown`）+ `recoverable`（是否可重试 / 换源恢复）——业务按 `category` 分支即可；`onLoadError` 为最终加载失败回调（含重试次数）。

### 网络恢复与重试（`behaviors.network`）

- **断网恢复（默认开启）**：断网时保持播放意图，恢复联网自动刷新链接续播（断网前手动暂停的不恢复）；音频错误（网络 / 源过期）自动重连，成功播放后重置恢复计数；
- **取链重试 `loadRetry`**：`service` 失败按指数退避重试（默认 3 次、首次延迟 1s）；`AbortError`（切歌取消）与「无播放地址」不重试。

### 下一首预加载（`behaviors.preloadNext`）

- **URL 预取（基础）**：进度到阈值后提前解析下一首播放地址写入 LRU 缓存，切歌命中直接复用免取链；支持随机模式预测、超时 abort；
- **媒体预取（可选增强，`mediaPreload`）**：`metadata` 隐藏 audio 预加载元数据；`range` fetch Range 预取首段字节进 HTTP 缓存（需服务端支持 206，不支持自动降级 metadata）；
- **开关语义**：`enabled: false` 只关闭主动预取（缓存仍保留）；`cacheTtlMs <= 0` 才彻底禁用缓存复用。

### 淡入淡出与跨域（`behaviors.fade`）

淡入淡出基于 Web Audio `MediaElementAudioSourceNode`，与频谱分析共用同一共享音频链路；`curve` 支持 `linear`（线性，默认）与 `equal-power`（等功率 sin² 曲线，听感更平滑）：

- **CORS 要求**：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；
- **自动降级**：不满足条件时自动降级为直接 play / pause（无淡入淡出）；已建图后切到不支持 CORS 的跨域源时**自动重建媒体元素**（新元素不建图走原生输出，无淡入淡出 / 频谱但不会静音，进度与播放状态自动迁移）。

### 歌词与频谱

- 歌词组件均为纯展示组件，接收 `currentTimeMs` 与歌词原文；时间通常来自 `usePlaybackTimeStore(selectPlaybackTimeMs)`。
- `Lrc` / `Yrc` 支持 `manualScroll` 手动滚动预览定位（点按 seek）、`offsetMs` 时间校准、CSS 变量样式定制（`className` 或 `style` 覆盖）。
- 频谱分析需要媒体元素设置 `crossOrigin="anonymous"` 且资源服务器返回 CORS 头；在 `AudioPlayer` 上传 `crossOrigin="anonymous"` 后，从 `usePlayerPhysicalStore(selectAudioEl)` 取元素传给 `AudioVisualizer`；跨域未配 CORS 时静默降级为无频谱（不静音）。

### 均衡器（`behaviors.eq`）

三段快捷 / 任意频段 / 内置预设三种形态按优先级取一（`bands` > `preset` > 三段快捷），挂在共享 Web Audio 链路上动态插拔（未启用不建图、原生直通）；增益调整 `setTargetAtTime` 平滑过渡（无 zipper），禁用 / 切预设先平滑回 0 再重建（无响度跳变）：

- `bassGain` / `midGain` / `trebleGain`：低音 / 中音 / 高音快捷增益（dB，建议 ±12）；
- `bands: { frequency, gain, q? }[]`：任意频段参数式，可搭 5 / 6 / 10 段图形均衡器；
- `preset`：内置六套预设（摇滚 / 流行 / 古典 / 爵士 / 人声 / 重低音，`EQ_PRESETS` 常量导出）。

### 播放历史（`useHistory`）

- **原子读写**：`useHistory` 返回 `addRecord` / `removeRecord` / `removeSong` / `clear` 与 `records`（流水）/ `recentList`（最近播放去重视图：次数 / 累计时长）；
- **接播放器事件**：`'played'` 事件（默认达标阈值 min(30s, 时长×30%)，可经 `behaviors.history` 配置）触发后 `addRecord` 入库，`thresholdMs` 一并记录供统计审计；
- **Kit无关持久化**：业务注入 `HistoryStorage`（localStorage / IndexedDB / 小程序 wx / AsyncStorage 均可），实例按 `namespace + storageKey` 隔离，登出传 `namespace: null` 自动清理；
- **恢复队列**：`context.queueSongIds` 记录当时队列，配合 `usePlayerActions` 的 `addSongsAndPlay` / `switchToPlaylistSong` 可一键恢复并定位。

### 快照与进度记忆（`getSnapshot` / `restoreSnapshot`）

- **原子读写**：`getSnapshot()` 导出列表 / 歌曲 / 模式 / 进度 / 音量 / 静音 / 倍速 / 洗牌顺序；`restoreSnapshot(snapshot, { autoPlay?, restoreTime? })` Partial 合并恢复——恢复歌曲走正常加载流程，进度等 `isReady` 后自动 seek；
- **持久化边界**：存储 key、介质、保存时机、账号隔离全部由业务负责（kit 不内置），跨端同步即「一端序列化 → 另一端 restoreSnapshot」。

### 主题定制（CSS 变量 / 暗色模式）

三级变量体系（调色板 `--music-kit-color-*` → 语义层 `--music-kit-*` → 组件层 `--lyric-*` / `--karaoke-*`）：

- **内置暗色主题**：根节点挂 `data-theme="dark"` 即生效（`<html data-theme="dark">` 或局部容器）；
- **业务换肤**：只需覆盖语义层变量（primary / bg / text / border / radius / font-size 等）；
- **背景挂根节点**：AudioPlayer / Audio 的背景与基础文字色由根节点承载，自定义布局（children）同样获得主题背景；
- KTV 歌词自成一系（深色舞台风），覆盖 `--karaoke-*` 组件变量换色。

## 注意事项

- **自动播放策略**：浏览器通常需要用户手势后才能有声播放；`autoPlay` 为尽力而为。
- **统一 CORS**：启用淡入淡出 / 频谱时，所有音频源需同源或配置 `crossOrigin="anonymous"` + CORS 头；不满足时自动降级（不静音），如需保留完整音效与频谱请业务侧统一 CORS。
- **HLS**：`.m3u8` 会自动走 HLS 适配器；支持原生 HLS 的浏览器直接播放，其余依赖 `hls.js`。
- **持久化**：player store 持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key：`player-store_${audioId}`），刷新恢复但不自动播放。
- **移动端依赖 `antd-mobile`**：使用 `react-music-kit/mobile` 前请安装 `antd-mobile`；只使用 PC 端时无需安装。
- **SSR**：媒体元素与浏览器 API 调用均在客户端副作用中执行，服务端渲染安全。

## 相关链接

- [PC 组件文档](/components/audio-player)
- [移动端组件文档](/mobiles/audio-player)
- [公共组件文档](/shareds/icons)
- [Hooks 文档](/hooks/use-audio)
- [状态管理](/stores)
- [GitHub 仓库](https://github.com/qyhqiu/react-music-kit)
