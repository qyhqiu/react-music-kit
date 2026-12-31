---
title: useMedia 通用媒体层
order: 1
nav:
  title: Hooks
  order: 2
group:
  title: 媒体层
  order: 1
mobile: false
---

# useMedia 通用媒体层

## 何时使用

`useMedia` 是**通用媒体层 Hook**，直接封装原生 `HTMLAudioElement` / `HTMLVideoElement`。纯 React 实现、不依赖任何全局 store，负责「元素生命周期 + 媒体事件 → React 状态 + 命令式操作」的完整闭环。

它是媒体层架构的底座：

```
useMedia（通用媒体层：元素创建 / 事件绑定 / Props 同步 / 切源 / 直播 DVR / HLS 适配 / 控制）
   └── useAudio（音频特化薄壳：h5 模式、audioEl / setAudioSrc / reloadSource）
```

> 当前库未提供独立的 `useVideo` Hook / `Video` 组件：视频场景可直接调用 `useMedia({ mediaType: "video", container })`，由 `container` 控制挂载位置与尺寸。

- 需要直接驱动音频或视频元素，但不想手写事件绑定、状态同步、切源竞态与卸载清理；
- 想用同一套 API 同时支持 audio / video（由 `mediaType` 决定元素类型），或封装自己的上层 Hook / 组件；
- 需要直播 / DVR / HLS 播放（`.m3u8` 自动适配，或通过 `sourceAdapter` 自定义源适配器）；
- 需要把媒体元素挂载到指定容器（`container`），由业务完全掌控位置与尺寸；
- `useAudio` 是它的音频特化薄壳（命名兼容 + `h5` 开关）；音频场景优先用 `useAudio`，视频场景或需要同时兼容两种 `mediaType` 时直接使用 `useMedia`。

主要特性：

- **两种元素创建模式**：`new Audio()` 虚拟模式（音频默认）/ 强制 DOM 标签模式（`useH5Tag`；video 恒走 DOM）
- **完整事件体系**：16 种媒体事件统一映射为 React 状态（播放 / 缓冲 / 进度 / 直播 / 错误等）
- **受控 props 同步**：`src`、`volume`、`playbackRate` 等 props 变化自动落到元素上，且与命令式 API 写入互不覆盖
- **预加载策略**：`preload` 支持 `none / metadata / auto`；与 `autoPlay` 语义冲突时由 `resolvePreload` 统一提升为 `auto`，避免「禁用预加载 → canplay 不触发 → 自动播放静默失败」
- **切源机制**：换 `src` 时的状态重置、自动播放、倍速纠偏、瞬时 abort 容错，以及 `isSwitchingSrcRef` 并发竞态拦截
- **直播 / DVR**：`isLive`、`seekable`、`isAtLiveEdge`、`canSeek`、`seekToLiveEdge` 等开箱即用
- **源适配器**：`.m3u8` 自动走 HLS 适配器（原生 HLS 或 hls.js），支持自定义 `sourceAdapter`
- **调试日志**：URL 带 `?debug=true` 时输出诊断信息（切源过程、错误详情、网络状态等）

## 代码演示

### 基础用法

用 `mediaType: "audio"` 直接创建音频元素，并展示播放按钮与进度：

<code src="./demo/basic.tsx"></code>

### 完整控制（进度 / 缓冲 / 音量 / 倍速 / 错误处理）

组合播放控制、音量、倍速与错误回调：

<code src="./demo/controls.tsx"></code>

### video 容器挂载

`mediaType: "video"` 时元素默认**离屏、不挂载到 body**，传入 `container`（`HTMLElement` 或 `RefObject`）即可把视频挂载到业务容器中：

<code src="./demo/video.tsx"></code>

### Web Audio GainNode 音量淡入淡出

`enableFade` 开启后，播放淡入 / 暂停淡出 / 切歌淡出通过共享 Web Audio 链路的 GainNode 实现（与 `useAudioGraph` 频谱分析共存，见「说明」）。`curve` 支持 `'linear'`（线性，默认）与 `'equal-power'`（等功率 sin² 曲线，听感更平滑）：

<code src="./demo/fadeIn-fadeOut.tsx"></code>

### 均衡器（三段快捷 / 内置预设 / 任意频段）

`eq` 启用后在共享 Web Audio 链路动态插入滤波链，三种形态按优先级取一：`bands`（任意频段参数式，可搭 5/6/10 段图形均衡器）> `preset`（内置六套预设）> 三段快捷（低音/中音/高音）；增益调整平滑过渡，未启用不建图、原生直通：

<code src="./demo/eq.tsx"></code>

### 媒体事件监听（`onMediaEvent`）

`onMediaEvent` 统一回调底层媒体事件（播放 / 暂停 / 结束 / 缓冲 / 拖拽 / 切源 / 错误等），适合事件埋点与联动：

<code src="./demo/media-events.tsx"></code>

### 直播 HLS（seekToLiveEdge / isAtLiveEdge / canSeek）

`.m3u8` 地址在 `sourceType` 默认 `"auto"` 时会自动走 HLS 适配器；通过 `isLive`、`isAtLiveEdge`、`canSeek`、`seekToLiveEdge` 适配直播与 DVR 回看：

<code src="./demo/hls.tsx"></code>

## API

### 入参（`IUseMediaOptions`）

| 属性                    | 类型                                                    | 默认值   | 说明                                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mediaType`             | `"audio" \| "video"`                                    | -        | **必填**，决定创建的元素类型（audio → `HTMLAudioElement`，video → `HTMLVideoElement`）                                                                                                                                                                                                                                                            |
| `useH5Tag`              | `boolean`                                               | `false`  | 是否强制用 `document.createElement` 创建并挂载：audio 默认 `new Audio()`，传 `true` 走 H5 `<audio>` 标签；video 恒走 DOM 元素                                                                                                                                                                                                                     |
| `container`             | `HTMLElement \| null \| RefObject<HTMLElement \| null>` | -        | 元素挂载容器；运行期解析 `ref.current`，容器变化时自动迁移且不重建元素。不传时 audio 的 H5 模式挂 body、其余离屏；video 默认离屏                                                                                                                                                                                                                  |
| `src`                   | `string`                                                | -        | 初始媒体地址；**后续变化会自动切源**（等同 `setSrc`），置空执行清源停止                                                                                                                                                                                                                                                                           |
| `crossOrigin`           | `"" \| "anonymous" \| "use-credentials"`                | -        | 跨域模式；**接 Web Audio 频谱分析必须设置**（通常 `anonymous`，且资源服务器支持 CORS）                                                                                                                                                                                                                                                            |
| `autoPlay`              | `boolean`                                               | `false`  | 首次挂载自动播放（受浏览器策略限制），并接管切源后的自动播放                                                                                                                                                                                                                                                                                      |
| `loop`                  | `boolean`                                               | `false`  | 循环播放（同步到 `el.loop`）                                                                                                                                                                                                                                                                                                                      |
| `volume`                | `number`                                                | `1`      | 初始音量，内部钳制到 `0 ~ 1`                                                                                                                                                                                                                                                                                                                      |
| `muted`                 | `boolean`                                               | `false`  | 初始静音                                                                                                                                                                                                                                                                                                                                          |
| `playbackRate`          | `number`                                                | `1`      | 初始倍速，内部钳制到 `0.25 ~ 4`                                                                                                                                                                                                                                                                                                                   |
| `preservesPitch`        | `boolean`                                               | `true`   | 变速时是否保持音调                                                                                                                                                                                                                                                                                                                                |
| `preload`               | `"none" \| "metadata" \| "auto"`                        | `"auto"` | 预加载策略；`autoPlay` 为 `true` 时内部自动把 `"none"` 提升为 `"auto"`                                                                                                                                                                                                                                                                            |
| `sourceType`            | `"auto" \| "native" \| "hls"`                           | `"auto"` | 源类型：`auto` 对 `.m3u8` 自动选择 HLS 适配（支持原生 HLS 的浏览器走原生，其余用 hls.js）；`hls` 强制走 HLS 适配器；`native` 直接交给原生元素                                                                                                                                                                                                     |
| `sourceAdapter`         | `SourceAdapter`                                         | -        | 自定义源适配器（优先于 `sourceType`）：`(el, src, ctx) => handle \| void \| Promise<handle \| void>`，`ctx` 提供 `setLive` / `emitError`，`handle` 可提供 `destroy` / `isLive` / `getLiveSyncPosition` / `seekToLiveEdge`                                                                                                                         |
| `liveEdgeThreshold`     | `number`                                                | `5`      | 距直播边缘多少秒内判定 `isAtLiveEdge`                                                                                                                                                                                                                                                                                                             |
| `enableFade`            | `boolean`                                               | `false`  | 是否启用淡入淡出（Web Audio GainNode）；跨域音频需 CORS（见「说明」），不满足时自动降级为直接播放                                                                                                                                                                                                                                                 |
| `fadeInDuration`        | `number`                                                | `200`    | 播放淡入时长（ms）                                                                                                                                                                                                                                                                                                                                |
| `fadeOutDuration`       | `number`                                                | `150`    | 暂停淡出时长（ms）                                                                                                                                                                                                                                                                                                                                |
| `switchFadeOutDuration` | `number`                                                | `80`     | 切歌 / 换源淡出时长（ms）                                                                                                                                                                                                                                                                                                                         |
| `curve`                 | `"linear" \| "equal-power"`                             | `linear` | 渐变曲线：`linear` 线性插值（gain 匀速变化）；`equal-power` 等功率曲线（sin² 插值，淡入快起缓收、淡出缓起快收，听感更平滑）                                                                                                                                                                                                                       |
| `eq`                    | `MediaEqConfig`                                         | -        | 均衡器，三种形态按优先级取一：`bands`（任意频段 `{ frequency, gain, q? }[]`）> `preset`（内置摇滚/流行/古典/爵士/人声/重低音，见 `EQ_PRESETS`）> 三段快捷（`bassGain`/`midGain`/`trebleGain`，lowshelf 100Hz / peaking 1kHz / highshelf 10kHz）；增益 dB、建议 ±12（自动截断）；启用时动态插入滤波链（需 CORS，同淡入淡出），未启用不建图原生直通 |
| `onMediaEvent`          | `(event: MediaEvent) => void`                           | -        | 底层媒体事件回调：`play` / `pause` / `ended` / `waiting` / `playing` / `seeking` / `seeked` / `canplay` / `emptied` / `durationchange` / `volumechange` / `ratechange` / `srcchange` / `autoPlayBlocked` / `error`（不含高频 `timeupdate` / `progress`）                                                                                          |
| `onTimeUpdate`          | `(time: number) => void`                                | -        | 进度回调（秒）；切源 / 拖动期间不会触发                                                                                                                                                                                                                                                                                                           |

### 返回值（`IMediaPlayerReturnProps`）

返回值 = 状态 + 操作 + 内部协调位。

#### 状态

| 字段             | 类型                                           | 说明                                                                                            |
| ---------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `mediaEl`        | `HTMLAudioElement \| HTMLVideoElement \| null` | 原生媒体元素（类型随 `mediaType` 收窄），用于频谱可视化、Canvas 绘制等；创建前为 `null`         |
| `isReady`        | `boolean`                                      | 已加载到可播放状态（`canplay` 之后为 `true`）                                                   |
| `src`            | `string`                                       | 当前绑定的媒体链接                                                                              |
| `paused`         | `boolean`                                      | `!playing` 的简写                                                                               |
| `playing`        | `boolean`                                      | **真实物理播放状态**（由元素事件驱动）                                                          |
| `currentTime`    | `number`                                       | 当前进度（秒）                                                                                  |
| `duration`       | `number`                                       | 总时长（秒）；直播流或未加载为 `0`                                                              |
| `buffering`      | `boolean`                                      | 是否在缓冲等待数据（`waiting` / `playing` 驱动）                                                |
| `buffered`       | `BufferedRange[]`                              | 已缓冲区间列表 `{ start, end }[]`                                                               |
| `ended`          | `boolean`                                      | 是否播放完毕                                                                                    |
| `isLive`         | `boolean`                                      | 是否直播流（适配器声明或 `duration === Infinity` 判定）                                         |
| `seeking`        | `boolean`                                      | 是否正在拖动进度                                                                                |
| `volume`         | `number`                                       | 当前音量（`0 ~ 1`）                                                                             |
| `muted`          | `boolean`                                      | 是否静音                                                                                        |
| `playbackRate`   | `number`                                       | 当前倍速                                                                                        |
| `preservesPitch` | `boolean`                                      | 是否保持音调                                                                                    |
| `seekable`       | `BufferedRange[]`                              | 可跳转区间列表（直播 DVR 判定、进度条可用范围）                                                 |
| `isAtLiveEdge`   | `boolean`                                      | 是否位于直播边缘（距直播边缘 ≤ `liveEdgeThreshold` 秒）                                         |
| `canSeek`        | `boolean`                                      | 当前是否可拖动：点播需 `duration > 0` 或存在 `seekable`；直播需具备 DVR 回看窗口（跨度 > 0.5s） |

#### 操作

| 方法                             | 签名                                               | 说明                                                                                                                       |
| -------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `play`                           | `() => Promise<void>`                              | 播放（幂等：进行中复用同一 Promise；`ended` 后自动回到开头；被策略拦截时降级为暂停）                                       |
| `pause`                          | `() => void`                                       | 暂停                                                                                                                       |
| `togglePlay`                     | `() => void`                                       | 播放 / 暂停切换                                                                                                            |
| `seek`                           | `(time: number) => void`                           | 跳到指定秒，钳制到可跳转范围；纯直播流忽略                                                                                 |
| `fastSeek`                       | `(time: number) => void`                           | 快速跳转（原生 `fastSeek` 支持时优先，否则退化为 `seek`）                                                                  |
| `setSrc`                         | `(next: string, autoPlayOpt?: boolean) => void`    | 切换媒体源；第二参数控制是否续播（缺省时保持切换前的播放状态）；传空串清源停止                                             |
| `setVolume`                      | `(v: number) => void`                              | 设置音量（钳制 `0 ~ 1`；> 0 时自动解除静音）                                                                               |
| `setPlaybackRate`                | `(rate: number) => void`                           | 设置倍速（钳制 `0.25 ~ 4`；纯直播无 DVR 时忽略）                                                                           |
| `setPreservesPitch`              | `(v: boolean) => void`                             | 设置是否保持音调                                                                                                           |
| `mute` / `unmute` / `toggleMute` | `() => void`                                       | 静音 / 取消静音 / 切换静音                                                                                                 |
| `seekToLiveEdge`                 | `(autoPlay?: boolean) => boolean`                  | 回到直播边缘：优先适配器 `getLiveSyncPosition`，回退 `seekable` / `buffered` 末端；`autoPlay` 默认 `true`；成功返回 `true` |
| `reload`                         | `(autoPlay?: boolean) => boolean`                  | 重新加载当前源；无源时返回 `false`                                                                                         |
| `internalRefs`                   | `{ isSwitchingSrcRef: MutableRefObject<boolean> }` | **内部联动 Ref（切源 / 换歌锁）**，供上层 Hook 做并发意图协调，业务层请勿直接操作                                          |

### 类型定义

```ts
import type { IMediaPlayerProps } from 'react-music-kit';

// 以下类型均从 react-music-kit 导出
export type MediaType = 'audio' | 'video';
export type SourceType = 'auto' | 'native' | 'hls';
export type MediaErrorReason =
  | 'MEDIA_ERR_ABORTED'
  | 'MEDIA_ERR_NETWORK'
  | 'MEDIA_ERR_DECODE'
  | 'MEDIA_ERR_SRC_NOT_SUPPORTED'
  | 'unknown';
export type BufferedRange = { start: number; end: number };

export interface SourceAdapterContext {
  /** 适配器声明当前源是否为直播流 */
  setLive: (live: boolean) => void;
  /** 适配器错误上报，映射为 onMediaEvent 的 error 事件 */
  emitError: (code: MediaErrorReason, message?: string) => void;
}

export interface SourceAdapterHandle {
  /** 卸载 / 切源时销毁 hls.js / MediaSource / 原生监听 */
  destroy?: () => void;
  isLive?: boolean;
  getLiveSyncPosition?: () => number | null;
  seekToLiveEdge?: () => number | void;
}

export type SourceAdapter = (
  el: HTMLMediaElement,
  src: string,
  ctx: SourceAdapterContext,
) => SourceAdapterHandle | void | Promise<SourceAdapterHandle | void>;

/** useMedia 入参：mediaType 必填，其余均继承通用媒体配置 */
export interface IUseMediaOptions<
  T extends MediaType = MediaType,
> extends IMediaPlayerProps {
  mediaType: T;
  useH5Tag?: boolean;
}
```

> `useMedia` 从 `react-music-kit/hooks` 导入；以上类型均从 `react-music-kit` 导出。

## 说明

### 目录结构

| 文件                         | 职责                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `index.ts`                   | Hook 实现与导出：创建元素、绑定事件、串起各子模块、组装返回值                         |
| `core/createMediaElement.ts` | 创建 `Audio` / `<audio>` / `<video>` 元素、移动端兼容属性、preload / crossOrigin 设置 |
| `core/bindEvents.ts`         | 16 种媒体事件 → React 状态的映射与卸载解绑                                            |
| `core/switchSrc.ts`          | 切源器：状态重置、适配器选择、自动播放、倍速纠偏、canplay 兜底                        |
| `api/useControls.ts`         | 命令式操作：play / pause / seek / 音量 / 倍速 / 静音 / 回到直播边缘等                 |
| `api/usePropSync.ts`         | 受控 props 同步（每个 prop 独立 effect）                                              |
| `utils/applyProps.ts`        | 把「最新属性快照」一次性应用到元素（切源后恢复用）                                    |
| `utils/buffered.ts`          | TimeRanges → 缓冲区间数组 + 相等比较（避免无谓渲染）                                  |
| `utils/container.ts`         | `resolveContainer`：解析 `HTMLElement` / `RefObject` 容器                             |
| `utils/hlsAdapter.ts`        | 内置 HLS 源适配器（hls.js，必要时回退原生 HLS）                                       |
| `utils/media.ts`             | 数值钳制（音量 0~1、倍速 0.25~4）、媒体错误码映射                                     |
| `utils/pitch.ts`             | preservesPitch 跨浏览器兼容（webkit / moz 前缀）                                      |
| `core/fadeController.ts`     | 淡入淡出控制器：共享 Web Audio 链路的 GainNode ramp（与频谱分析共存）                 |
| `utils/preload.ts`           | `resolvePreload`：preload 与 autoPlay 的统一解析规则（三处共用）                      |
| `refs/useMounted.ts`         | 挂载状态 ref，异步回调守卫，防卸载后 setState                                         |
| `constants.ts`               | 错误文案、切源 / 兜底超时、倍速纠偏参数、DVR 判定阈值                                 |

### 核心机制

#### 1. 元素创建与挂载

- 默认 `audio` 用 `new Audio()`（虚拟模式，不挂 DOM）；
- `useH5Tag: true`（或环境不支持 `Audio` 构造器）时 `document.createElement("audio")` 并 append 到 `body`（带 `data-media-player="useMedia"` 调试标记），便于部分移动端浏览器 / 微信内联播放；
- `video` 恒用 `document.createElement("video")`，**不会自动挂载到 body**（默认离屏），需要业务通过 `container` 或自行挂载 `mediaEl`；
- **`preload` 与 `crossOrigin` 必须在 `src` 之前设置**——资源选择算法只在首次加载时读取这些提示，先设 `src` 再改会错过首次请求；
- 统一设置 `playsinline` / `webkit-playsinline` / `x5-playsinline`、AirPlay 允许等兼容属性；
- `container` 挂载在 `useLayoutEffect` 中执行且无依赖数组：每次渲染在运行期解析容器（ref attach 不触发 re-render），已挂载时为空操作，容器变化时 `appendChild` 自动迁移节点，不重建元素、不中断播放。

#### 2. 事件 → 状态映射（`core/bindEvents.ts`）

| 事件                                | 状态更新                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `play`                              | `playing = true`，`ended = false`                                                                                                                                                                                                     |
| `pause`                             | `playing = false`，`buffering = false`                                                                                                                                                                                                |
| `ended`                             | `playing = false`，`ended = true`，`buffering = false`                                                                                                                                                                                |
| `timeupdate`                        | 非拖动、非切源中才同步 `currentTime` 并触发 `onTimeUpdate`，同时刷新直播边缘状态                                                                                                                                                      |
| `loadedmetadata` / `durationchange` | 计算 `duration` 与 `isLive`（适配器声明优先，其次有限时长 / `Infinity`），并刷新可跳转区间                                                                                                                                            |
| `progress`                          | 更新 `buffered`（与上一次相等则不 setState，避免无谓渲染）并刷新直播状态                                                                                                                                                              |
| `volumechange`                      | 同步 `volume` / `muted`                                                                                                                                                                                                               |
| `ratechange`                        | 纠偏 `playbackRate` 并同步状态                                                                                                                                                                                                        |
| `waiting` / `playing`               | `buffering = true` / `false`                                                                                                                                                                                                          |
| `seeking` / `seeked`                | `seeking = true` / `false`（`seeked` 时刷新直播状态）                                                                                                                                                                                 |
| `canplay`                           | `isReady = true`，`buffering = false`                                                                                                                                                                                                 |
| `error`                             | 见「错误处理」                                                                                                                                                                                                                        |
| `autoPlayBlocked`（非元素事件）     | 浏览器自动播放策略拒绝无手势 `play()`（`NotAllowedError`）——经 `onMediaEvent` 上报，上层 `useAudioPlayer` 回退播放意图并转发业务事件 `autoPlayBlocked`；**同一播放周期只报一次**（真实出声后复位，避免意图对账重试造成重复提示/埋点） |
| `emptied`                           | 重置进度类状态（时长 / 缓冲 / 当前时间 / 结束标记 / 直播标记等）                                                                                                                                                                      |

所有 setState 前都检查挂载状态（`refs/useMounted.ts`），防止卸载后异步事件泄漏。

#### 3. Props 同步与 `latestPropsRef`

- 每个 prop 独立 effect，只更新对应字段，**避免互相覆盖命令式 API 的写入**（如 `setVolume` 后再改 `playbackRate` prop 不会把音量冲掉）；
- `latestPropsRef` 保存「最新属性快照」，命令式 API 也写入它；切源后通过 `utils/applyProps.ts` 一次性恢复音量 / 静音 / 倍速 / 音调（元素 `load()` 后这些属性可能丢失）；
- `autoPlay` 有意**不**写入 `el.autoplay`，自动播放完全由代码控制，避免双写；
- `preload` 动态同步也走 `resolvePreload`，避免覆盖初始化时的提升。

#### 4. preload 策略

`preload="none"`（禁用预加载）与 `autoPlay`（想尽早播）语义冲突：`none` 下 `canplay` 可能不触发，自动播放会静默失败。`resolvePreload(preload, autoPlay)` 统一解析规则：

- **即将自动播放**（首次挂载 `autoPlay` / 切源续播）且 `preload === "none"` → 提升为 `"auto"`；
- 其余情况忠实返回用户传入值。

该函数在**三处共用**（Hook 初始化 / `usePropSync` 动态同步 / `switchSrc` 切源），保证规则不漂移；手动 `play()` 本身会强制加载，不受 `preload="none"` 影响。

#### 5. 切源流程（`core/switchSrc.ts`）

```
switchSrc(next, autoPlay?)
 1. 清理上一轮残留（canplay 监听、兜底定时器、倍速纠偏）
 2. 复位源引用与适配器
 3. 记录 wasPlaying，决定是否续播（autoPlayOpt ?? wasPlaying）
 4. pause + 标记「预期 abort」窗口（300ms 内忽略 error code=1）
 5. 置 isSwitchingSrc，重置 seeking / 时长 / 缓冲 / ended / 直播 / 可跳转状态
 6. removeAttribute('src') + load()     ← 清旧源（触发 emptied / 瞬时 abort）
 7. 续播时 preload 按 resolvePreload 提升，避免 canplay 不触发
 8. 选择源适配器：
      - sourceAdapter 优先；
      - sourceType === "hls"，或 "auto" 且 URL 命中 .m3u8 → HLS 适配器；
      - 否则走原生：el.src = next + load() + applyLatestProps
 9. 倍速纠偏：立即 + 关键事件 once 监听 + 100ms 轮询 ×10
10. 就绪后自动播放：canplay / readyState≥HAVE_FUTURE_DATA / 1000ms 兜底
11. 被浏览器拦截（NotAllowedError）→ 降级为暂停态
```

**`src` prop 变化**与 `setSrc()` 走同一条路径；`src` 置空则执行「清源停止」分支（重置全部状态）。

**并发竞态拦截（`isSwitchingSrcRef`）**：整个切源流程中该 ref 保持 `true`，**直到自动播放的 `el.play()` 彻底落定（`finally`）才复位**——上层 Hook（如 `useAudioPlayer` 的意图协调）在此期间被拦截，绝不干预，避免「切源自动播放」与「意图对账 play/pause」并发打架。不满足自动播放条件时（无续播意图 / 无 src）会立刻复位，不会卡住外部逻辑。

#### 6. 自动播放与浏览器策略

- 首次挂载：`autoPlay && src` 时在 `canplay` 或 300ms 兜底定时器触发一次播放；
- 切源：按上述流程在就绪后尝试播放；
- 所有 `play()` 都捕获 `NotAllowedError`（用户无手势，浏览器拦截 → 降级为暂停态）与 `AbortError`（中断播放，静默忽略）；
- 因此 `autoPlay` 是「尽力而为」：现代浏览器通常要求页面有过一次用户手势，或媒体处于静音状态（视频场景可配合 `muted: true`）。

#### 7. 切源后的倍速纠偏

换源后浏览器可能重置 `playbackRate`，故在 `loadstart / loadedmetadata / loadeddata / canplay / canplaythrough / playing` 事件上挂一次性纠偏监听，同时 100ms 间隔轮询 10 次兜底（容差 `0.001`）。

#### 8. 错误处理

- 媒体错误码映射为 `MediaErrorReason`：`1 → MEDIA_ERR_ABORTED`、`2 → MEDIA_ERR_NETWORK`、`3 → MEDIA_ERR_DECODE`、`4 → MEDIA_ERR_SRC_NOT_SUPPORTED`（`NETWORK_NO_SOURCE` 时归为 `MEDIA_ERR_NETWORK`），其他 → `unknown`；
- 切源 / 销毁产生的瞬时 abort 在宽限窗口（`EXPECT_ABORT_MS` 300 / `DESTROY_ABORT_MS` 500）内被忽略，不打扰用户；
- 真实错误统一以 `onMediaEvent({ type: 'error', code, message })` ；适配器通过 `ctx.emitError` 上报的错误同样走该事件（如未安装 `hls.js`）；
- URL 带 `?debug=true` 时额外打印诊断信息（错误码、`networkState`、`readyState`、src、在线状态等，`isDebug` 见 `src/utils/const.ts`）。

#### 9. 直播 / DVR 与 HLS

- **直播识别**：适配器声明直播优先，其次 `duration === Infinity`；直播时 `duration` 归 `0`、`isLive = true`；
- **可跳转范围**：`seekable` 实时同步；`canSeek` 在直播下要求 `seekable` 跨度大于 `0.5s`（具备 DVR 回看窗口）；
- **直播边缘**：`isAtLiveEdge` 由当前时间与直播边缘（适配器 `getLiveSyncPosition` 或 `seekable` / `buffered` 末端）的差值是否 ≤ `liveEdgeThreshold`（默认 5s）判定；
- **回到直播边缘**：`seekToLiveEdge(autoPlay?)` 优先取适配器位置，回退 `seekable` / `buffered` 末端并钳制，默认同时恢复播放；
- **HLS**：`sourceType` 默认 `"auto"`，`.m3u8` 自动启用适配器——支持原生 HLS 的浏览器直接原生播放，其余通过 `hls.js`（peerDependency，动态 import）播放；未安装且不支持原生时触发 `MEDIA_ERR_SRC_NOT_SUPPORTED` 错误；也可通过 `sourceAdapter` 注入自定义实现。

#### 10. 音量淡入淡出（[core/fadeController.ts](core/fadeController.ts)，`enableFade`）

- **共享音频链路**：淡入淡出与 [`useAudioGraph`](../../hooks/useAudioGraph/README.md) 频谱分析共用同一条「source → gain → destination」链路（见 [webAudioGraph](../../utils/webAudioGraph.ts)）——同一元素只会创建一次 `MediaElementSource`，淡入淡出操作共享 gain，频谱分析从 source 分支接 AnalyserNode，两者**互不冲突、可同时开启**；
- **降级策略**：环境不支持 Web Audio、或元素跨域未配置 CORS 导致无法创建 source 时，淡入淡出静默失效，播放走原生路径（不影响声音）；
- **能力**：`play` 前 `prepareFadeIn`（gain 置 0）+ `fadeIn`（ramp 到 1）；`pauseWithFadeOut` 淡出后暂停；切歌走 `switchFadeOutDuration`；渐变曲线由 `curve` 决定（`linear` 用 `linearRampToValueAtTime`，`equal-power` 用 `setValueCurveAtTime` 预生成 sin² 曲线）；`abortFade` 只中断淡入淡出不动 gain（暂停/切源链路用，避免去咔哒尾巴爆音），`cancel` 额外恢复 gain=1（play 失败兜底 / 关闭淡入淡出）；

**均衡器**（[core/eqController.ts](core/eqController.ts)，`eq`）：

- **形态**：三级优先级归一为滤波链——`bands`（任意频段，peaking，Q 默认 1.1）> `preset`（`EQ_PRESETS` 六套：摇滚/流行/古典/爵士/人声/重低音，展开为标准 10 段 `EQ_FREQUENCIES` 31Hz~16kHz）> 三段快捷（lowshelf 100Hz / peaking 1kHz Q=0.7 / highshelf 10kHz）；
- **动态插拔**：启用时在共享图插入 `source → EQ → gain`；未启用不建图、原生直通，不影响降级语义；
- **无爆音**：增益调整走 `setTargetAtTime` 平滑过渡（无 zipper）；启用时以 0dB 起步再平滑到目标；禁用或频段结构变化（切预设 / 改 bands）时先平滑回 0 再重建（无响度跳变）；
- **与淡入淡出共存**：EQ 在 gain 之前，fade 照常作用于 EQ 后的信号；频谱分析从 source 分支读取（**EQ 前的原始信号**，视觉不随 EQ 变化）；
- **AudioContext 自动恢复（统一收口）**：建图发生在用户手势前时 context 处于 suspended（此时所有经图路由的声音整体静音）；恢复由**共享图统一负责**（[webAudioGraph](../../utils/webAudioGraph.ts) 建图时挂 `'play'` 监听 + 立即尝试一次）——fade / EQ / 频谱及未来任何消费者接入图即自动获得，无需各自实现 resume；
- 启用后元素仍可继续使用 `volume` / `muted`（元素音量在进入 Web Audio 链路前生效）。

**淡入淡出与跨域**：淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级**（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。

#### 11. 卸载清理

卸载时：解绑全部事件、清理定时器与 pending Promise、销毁当前源适配器、`pause()`；H5 / DOM 元素已挂载的从 DOM 摘除，虚拟模式 `removeAttribute('src') + load()`（并进入销毁 abort 宽限期），最后显式重置状态并置 `mediaEl = null`。

### 注意事项

- **每个实例一个元素**：每次调用 `useMedia` 都会创建一个独立媒体元素，卸载即销毁；不要在列表项中滥用（必要时提升到父级）。
- **video 默认离屏**：`mediaType: "video"` 必须传 `container`（或手动挂载 `mediaEl`）才能显示；容器本身不会自动给 video 设定尺寸，需要业务通过样式控制。
- **启用淡入淡出 / 频谱时统一 CORS**：淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级**（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。
- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为；视频有声自动播放通常会被拦截，可先 `muted: true` 或等待用户手势后手动 `play()`。
- **`preload` 与 `autoPlay` 的协同**：Hook 内部只在「首次挂载自动播放」「切源续播」以及「`autoPlay` prop 为 true 时」通过 `resolvePreload` 把 `none` 提升为 `auto`，其余场景保持用户传入值；手动 `play()` 本身会强制加载。
- **`crossOrigin` 与 CORS**：不设置时元素默认同源策略，跨域媒体能播但 Web Audio 分析器可能拿到静音数据；设置了则要求资源服务器返回 CORS 头。
- **切源期间状态会短暂归零**：`currentTime` / `duration` / `isReady` 等在换源瞬间被重置，UI 需容忍此过渡（可用 `isReady` 或 `buffering` 展示加载态）。
- **`seek` 对纯直播流无效**；直播改倍速仅在存在 DVR 回看窗口时生效。
- **音量 / 倍速会被钳制**：`setVolume` 自动钳制 `0 ~ 1`，`setPlaybackRate` 自动钳制 `0.25 ~ 4`。
- **调试日志**：诊断日志仅在 URL 带 `?debug=true` 时输出，生产环境默认静默。
- **SSR 安全**：元素在 `useEffect` 中创建（`window` / `document` 守卫），服务端渲染时状态均为初始值。
