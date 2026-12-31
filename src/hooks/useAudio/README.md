---
title: useAudio 音频播放
order: 2
nav:
  title: Hooks
  order: 2
group:
  title: 媒体层
  order: 4
mobile: false
---

# useAudio 音频播放

## 何时使用

`useAudio` 是**音频播放 Hook**，也是通用媒体层 `useMedia` 的 audio 特化薄壳。它直接封装原生 `HTMLAudioElement`，纯 React 实现、不依赖任何全局 store，提供「元素生命周期 + 媒体事件 → React 状态 + 命令式操作」的完整音频播放能力。

```
useMedia（通用媒体层：元素 / 事件 / props 同步 / 切源 / 直播 DVR / HLS 适配器）
   └── useAudio（音频特化：h5 模式、历史命名 audioEl / setAudioSrc / reloadSource）
```

- 单曲 / BGM / 提示音等只需要一个音频实例的场景；
- 需要音频播放控制、进度 / 缓冲、音量 / 倍速、直播流 / HLS 或切源能力时；
- 移动端 / 微信 WebView 需要 H5 `<audio>` 标签模式（`h5: true`）时；
- 需要基于历史 `useAudio` API（`audioEl` / `setAudioSrc` / `reloadSource` / `h5`）保持兼容的已有业务代码时。

`useAudio` 相对 `useMedia` 只做两件事：

1. 把 `h5` 映射为 `useMedia` 的 `useH5Tag`，内部固定 `mediaType: "audio"`；
2. 把 `mediaEl` / `setSrc` / `reload` 重命名为 `audioEl` / `setAudioSrc` / `reloadSource`，保持历史公开 API 不变。

其余媒体逻辑（事件、切源、直播 / DVR、HLS 适配器、倍速纠偏等）全部复用 `useMedia`。

## 代码演示

### 基础用法

播放 / 暂停与进度展示：

<code src="./demo/basic.tsx"></code>

### 直播 HLS

传入 `.m3u8` 地址时，`sourceType` 默认 `"auto"` 会自动选择 HLS 适配器（支持原生 HLS 的浏览器走原生，其余使用 `hls.js`）。通过 `isLive`、`isAtLiveEdge`、`canSeek` 与 `seekToLiveEdge` 适配直播场景：

<code src="./demo/hls.tsx"></code>

### 倍速与音量

通过命令式 API 动态调整音量、静音、倍速与音调保持：

<code src="./demo/rate-volume.tsx"></code>

### h5 模式

开启 `h5: true` 后不再使用 `new Audio()`，而是创建原生 `<audio>` 标签并挂载到 `document.body`（带 `data-media-player="useMedia"` 标记），用于兼容部分移动端浏览器 / 微信内联播放：

<code src="./demo/h5.tsx"></code>

## API

### 入参（`IAudioPlayerProps`）

`IAudioPlayerProps = Omit<IMediaPlayerProps, "container"> & IAudioConfig`，即通用媒体配置 + 音频特化的 `h5` 开关；**不包含** `mediaType` / `useH5Tag` / `container` / `poster` / `controls`。

| 属性                    | 类型                                     | 默认值   | 说明                                                                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`                   | `string`                                 | -        | 初始音频地址；**后续变化会自动切换音源**（等同 `setAudioSrc`），置空执行清源停止                                                                                                                                                                         |
| `h5`                    | `boolean`                                | `false`  | `true` 时用 `<audio>` 标签创建并挂载到 `document.body`（部分移动端 / 微信内联播放需要）；映射到底层 `useH5Tag`                                                                                                                                           |
| `crossOrigin`           | `"" \| "anonymous" \| "use-credentials"` | -        | 跨域模式；**接 Web Audio 频谱分析必须设置**（通常 `anonymous`，且资源服务器支持 CORS）                                                                                                                                                                   |
| `autoPlay`              | `boolean`                                | `false`  | 首次挂载自动播放（受浏览器策略限制），并接管切源后的自动播放                                                                                                                                                                                             |
| `loop`                  | `boolean`                                | `false`  | 循环播放（同步到 `el.loop`）                                                                                                                                                                                                                             |
| `volume`                | `number`                                 | `1`      | 初始音量，内部钳制到 `0 ~ 1`                                                                                                                                                                                                                             |
| `muted`                 | `boolean`                                | `false`  | 初始静音                                                                                                                                                                                                                                                 |
| `playbackRate`          | `number`                                 | `1`      | 初始倍速，内部钳制到 `0.25 ~ 4`                                                                                                                                                                                                                          |
| `preservesPitch`        | `boolean`                                | `true`   | 变速时是否保持音调                                                                                                                                                                                                                                       |
| `preload`               | `"none" \| "metadata" \| "auto"`         | `"auto"` | 预加载策略；`autoPlay` 为 `true` 时内部自动把 `"none"` 提升为 `"auto"`                                                                                                                                                                                   |
| `sourceType`            | `"auto" \| "native" \| "hls"`            | `"auto"` | 源类型：`auto` 对 `.m3u8` 自动选择 HLS 适配；`hls` 强制走 HLS 适配器；`native` 直接交给原生元素                                                                                                                                                          |
| `sourceAdapter`         | `SourceAdapter`                          | -        | 自定义源适配器（优先于 `sourceType`）                                                                                                                                                                                                                    |
| `liveEdgeThreshold`     | `number`                                 | `5`      | 距直播边缘多少秒内判定 `isAtLiveEdge`                                                                                                                                                                                                                    |
| `enableFade`            | `boolean`                                | `false`  | 是否启用淡入淡出（Web Audio GainNode）；跨域音频需 CORS，不满足时自动降级为直接播放                                                                                                                                                                      |
| `fadeInDuration`        | `number`                                 | `200`    | 播放淡入时长（ms）                                                                                                                                                                                                                                       |
| `fadeOutDuration`       | `number`                                 | `150`    | 暂停淡出时长（ms）                                                                                                                                                                                                                                       |
| `switchFadeOutDuration` | `number`                                 | `80`     | 切歌 / 换源淡出时长（ms）                                                                                                                                                                                                                                |
| `onMediaEvent`          | `(event: MediaEvent) => void`            | -        | 底层媒体事件回调：`play` / `pause` / `ended` / `waiting` / `playing` / `seeking` / `seeked` / `canplay` / `emptied` / `durationchange` / `volumechange` / `ratechange` / `srcchange` / `autoPlayBlocked` / `error`（不含高频 `timeupdate` / `progress`） |
| `onTimeUpdate`          | `(time: number) => void`                 | -        | 进度回调（秒）；切源 / 拖动期间不会触发                                                                                                                                                                                                                  |

### 返回值（`IAudioPlayerReturnProps`）

返回值与 `useMedia` 完全一致，仅存在以下命名差异：

| useMedia  | useAudio       |
| --------- | -------------- |
| `mediaEl` | `audioEl`      |
| `setSrc`  | `setAudioSrc`  |
| `reload`  | `reloadSource` |

#### 状态

| 字段             | 类型                       | 说明                                                                                            |
| ---------------- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| `audioEl`        | `HTMLAudioElement \| null` | 原生 audio 元素，用于频谱可视化等；元素创建前为 `null`                                          |
| `isReady`        | `boolean`                  | 已加载到可播放状态（`canplay` 之后为 `true`）                                                   |
| `src`            | `string`                   | 当前绑定的音频链接                                                                              |
| `paused`         | `boolean`                  | `!playing` 的简写                                                                               |
| `playing`        | `boolean`                  | **真实物理播放状态**（由元素事件驱动）                                                          |
| `currentTime`    | `number`                   | 当前进度（秒）                                                                                  |
| `duration`       | `number`                   | 总时长（秒）；直播流或未加载为 `0`                                                              |
| `buffering`      | `boolean`                  | 是否在缓冲等待数据（`waiting` / `playing` 驱动）                                                |
| `buffered`       | `BufferedRange[]`          | 已缓冲区间列表 `{ start, end }[]`                                                               |
| `ended`          | `boolean`                  | 是否播放完毕                                                                                    |
| `isLive`         | `boolean`                  | 是否直播流（适配器声明或 `duration === Infinity` 判定）                                         |
| `seeking`        | `boolean`                  | 是否正在拖动进度                                                                                |
| `volume`         | `number`                   | 当前音量（`0 ~ 1`）                                                                             |
| `muted`          | `boolean`                  | 是否静音                                                                                        |
| `playbackRate`   | `number`                   | 当前倍速                                                                                        |
| `preservesPitch` | `boolean`                  | 是否保持音调                                                                                    |
| `seekable`       | `BufferedRange[]`          | 可跳转区间列表（直播 DVR 判定、进度条可用范围）                                                 |
| `isAtLiveEdge`   | `boolean`                  | 是否位于直播边缘（距直播边缘 ≤ `liveEdgeThreshold` 秒）                                         |
| `canSeek`        | `boolean`                  | 当前是否可拖动：点播需 `duration > 0` 或存在 `seekable`；直播需具备 DVR 回看窗口（跨度 > 0.5s） |

#### 操作

| 方法                             | 签名                                               | 说明                                                                                                                       |
| -------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `play`                           | `() => Promise<void>`                              | 播放（幂等：进行中复用同一 Promise；`ended` 后自动回到开头；被策略拦截时降级为暂停）                                       |
| `pause`                          | `() => void`                                       | 暂停                                                                                                                       |
| `togglePlay`                     | `() => void`                                       | 播放 / 暂停切换                                                                                                            |
| `seek`                           | `(time: number) => void`                           | 跳到指定秒，钳制到可跳转范围；纯直播流忽略                                                                                 |
| `fastSeek`                       | `(time: number) => void`                           | 快速跳转（原生 `fastSeek` 支持时优先，否则退化为 `seek`）                                                                  |
| `setAudioSrc`                    | `(next: string, autoPlayOpt?: boolean) => void`    | 切换音源；第二参数控制是否续播（缺省时保持切换前的播放状态）；传空串清源停止                                               |
| `setVolume`                      | `(v: number) => void`                              | 设置音量（钳制 `0 ~ 1`；> 0 时自动解除静音）                                                                               |
| `setPlaybackRate`                | `(rate: number) => void`                           | 设置倍速（钳制 `0.25 ~ 4`；纯直播无 DVR 时忽略）                                                                           |
| `setPreservesPitch`              | `(v: boolean) => void`                             | 设置是否保持音调                                                                                                           |
| `mute` / `unmute` / `toggleMute` | `() => void`                                       | 静音 / 取消静音 / 切换静音                                                                                                 |
| `seekToLiveEdge`                 | `(autoPlay?: boolean) => boolean`                  | 回到直播边缘：优先适配器 `getLiveSyncPosition`，回退 `seekable` / `buffered` 末端；`autoPlay` 默认 `true`；成功返回 `true` |
| `reloadSource`                   | `(autoPlay?: boolean) => boolean`                  | 重新加载当前音源；无源时返回 `false`                                                                                       |
| `internalRefs`                   | `{ isSwitchingSrcRef: MutableRefObject<boolean> }` | **内部联动 Ref（切源 / 换歌锁）**，供上层 Hook（如 `useAudioPlayer`）做并发意图协调，业务层请勿直接操作                    |

### 类型定义

```ts
import type {
  IMediaActions,
  IMediaConfig,
  IMediaPlayerProps,
  IMediaPlayerReturnProps,
  IMediaState,
} from 'react-music-kit';

// 以下类型均从 react-music-kit 导出
/** useAudio 入参 = 通用媒体配置（去掉 container）+ 音频特化 h5 开关 */
export interface IAudioPlayerProps
  extends Omit<IMediaPlayerProps, 'container'>, IAudioConfig {}

export interface IAudioConfig extends IMediaConfig {
  /** 是否使用 H5 原生 <audio> 标签模式 */
  h5?: boolean;
}

export interface IAudioState extends Omit<
  IMediaState<HTMLAudioElement>,
  'mediaEl'
> {
  /** 原生 audio 元素；元素创建前为 null */
  audioEl: HTMLAudioElement | null;
}

export interface IAudioActions extends Omit<IMediaActions, 'setSrc'> {
  /** 切换音源（第二参数控制是否自动播放） */
  setAudioSrc: (nextSrc: string, autoPlayOpt?: boolean) => void;
}

/** useAudio 返回值 = 状态 + 操作，仅命名与 useMedia 不同 */
export interface IAudioPlayerReturnProps
  extends
    Omit<
      IMediaPlayerReturnProps<HTMLAudioElement>,
      'mediaEl' | 'setSrc' | 'reload'
    >,
    IAudioState,
    IAudioActions {
  reloadSource: (autoPlay?: boolean) => boolean;
}
```

## 说明

### h5 模式

- `h5: false`（默认）：内部优先 `new Audio()` 创建虚拟音频元素，不挂载 DOM，卸载时清理源并暂停；
- `h5: true`：内部通过 `document.createElement("audio")` 创建元素，设置 `data-media-player="useMedia"` 标记并 `appendChild` 到 `document.body`；卸载时会从 DOM 中移除该节点；
- 无论哪种模式，都会在设置 `src` 前写入 `preload` / `crossOrigin`，并统一设置 `playsinline`、`webkit-playsinline`、`x5-playsinline`、`x-webkit-airplay` 等移动端兼容属性；
- `useAudio` 不接受 `container`：需要把音频元素放到自定义容器时请直接使用 `useMedia`（`mediaType: "audio"`）或自行处理 `audioEl`。

### 历史 API 命名

为兼容早期基于 `useAudio` 编写的代码，audio 场景保留了历史命名：

- 元素：`audioEl`（对应 `useMedia` 的 `mediaEl`）
- 切源：`setAudioSrc`（对应 `setSrc`，签名 `(nextSrc, autoPlayOpt?)` 一致）
- 重载：`reloadSource`（对应 `reload`，签名 `(autoPlay?) => boolean` 一致）
- 标签模式：`h5`（对应 `useMedia` 的 `useH5Tag`）

其余状态与操作方法（`play` / `pause` / `togglePlay` / `seek` / `setVolume` / `setPlaybackRate` / `mute` / `seekToLiveEdge` 等）与 `useMedia` 完全一致。

### 核心能力

- **事件驱动状态**：16 种媒体事件映射为 React 状态，切源 / 拖动期间不会把中间态写回 `currentTime`，卸载后异步回调自动守卫；
- **受控 props 同步**：`volume` / `muted` / `playbackRate` / `preservesPitch` / `loop` / `preload` 变化自动同步，且不与命令式 API 互相覆盖；
- **切源机制**：`src` 变化与 `setAudioSrc` 走同一路径，包含状态重置、续播判定、倍速纠偏、瞬时 abort 容错与 `isSwitchingSrcRef` 并发竞态拦截；
- **preload 与 autoPlay 协同**：即将自动播放时 `preload="none"` 自动提升为 `"auto"`，避免 `canplay` 不触发导致自动播放静默失败；
- **直播 / DVR**：`isLive` 自动识别，`isAtLiveEdge` / `seekToLiveEdge` / `canSeek` 适配直播与回看；
- **错误处理**：统一通过 `onMediaEvent({ type: 'error', code, message })` 获取，`code` 区分 `MEDIA_ERR_ABORTED` / `MEDIA_ERR_NETWORK` / `MEDIA_ERR_DECODE` / `MEDIA_ERR_SRC_NOT_SUPPORTED` / `unknown`，切源瞬时 abort 在宽限窗口内忽略；
- **HLS 适配**：`.m3u8` 自动走 HLS 适配器（`hls.js` 为 peerDependency）；也可通过 `sourceAdapter` 自定义；
- **调试日志**：URL 带 `?debug=true` 时输出切源 / 错误诊断信息。

### 注意事项

- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为，通常需要用户手势后才能出声；被拦截时静默降级为暂停态。
- **跨域与频谱**：`crossOrigin` 必须在首次加载前设置（内部已保证）；接 `useAudioGraph` 等 Web Audio 分析器时需 `crossOrigin: "anonymous"` 且资源服务器支持 CORS。
- **音量 / 倍速钳制**：`setVolume` 自动钳制 `0 ~ 1`，`setPlaybackRate` 自动钳制 `0.25 ~ 4`；`setVolume(>0)` 会自动解除静音。
- **`seek` 对纯直播流无效**；直播改倍速仅在存在 DVR 回看窗口时生效。
- **每个实例一个元素**：每次调用 `useAudio` 都会创建一个独立音频元素，卸载即销毁；列表场景请在父级复用或配合上层 `useAudioPlayer` / `Audio` 组件使用。
- **启用淡入淡出 / 频谱时统一 CORS**：淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级**（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。
- **与上层的关系**：`useAudioPlayer` 与 `Audio` 组件均构建在 `useAudio` 之上；需要 video 能力时直接使用 `useMedia({ mediaType: "video", ... })`，需要 audio / video 通用底层能力时也使用 `useMedia`。
- **导出路径**：`import { useAudio } from 'react-music-kit/hooks'`；相关类型（`IAudioPlayerProps`、`IAudioState`、`IAudioActions`、`IAudioPlayerReturnProps`、`SourceAdapter` 等）从 `react-music-kit` 导入。
