---
title: Audio 音频组件
order: 1
nav:
  title: Mobile
  order: 1
group:
  title: 播放器
  order: 1
---

# Audio 音频组件 Mobile

## 何时使用

`Audio` 是**移动端通用音频 UI 组件**，基于 [`useAudio`](../../hooks/useAudio/README.md) Hook 封装，UI 实现依赖 `antd-mobile`。一个组件即可完成「创建音频元素 + 播放控制 + 进度展示 + 预设布局」，所有播放能力仍然来自 `useAudio`。

> PC 端请使用 [`react-music-kit/pc/Audio`](../../pc/components/Audio/README.md)（或根入口 `react-music-kit`）。

- **内置预设布局**：`progress`（进度条版，默认）/ `icon`（仅播放按钮），以及 `type="none"` 自由组装；`controls` 兼容保留，渲染与 `progress` 相同布局
- **完全自定义**：`type="none"` + `children` 自由组装；也可以在使用预设的基础上追加自定义内容
- **组合式子组件**：`Audio.PlayButton` / `Audio.ProgressBar` / `Audio.TimeDisplay` / `Audio.MuteButton`，可单独取用
- **时间复合组件**：`Audio.TimeDisplay` 支持 `split` 左右分栏，挂载 `TimeDisplay.CurrentTime` / `TimeDisplay.Duration` 子组件
- **高频状态精准订阅**：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable` 抽离到独立的**迷你高频 store**，通过 `useAudioSelector(selector)` 精准订阅——高频更新只重渲染订阅了对应字段的子组件，整棵子树不受影响
- **直播流适配**：`isLive` 时进度条 / 时间展示渲染直播图标
- **独立无全局 store**：组件内部自己持有音频元素，不依赖任何全局状态，适合单曲 / BGM / 提示音 / 直播等场景
- **与 [AudioPlayer](../AudioPlayer/README.md) 的分工**：`Audio` 面向单个音源，不管播放列表与业务；需要列表、播放模式、取播放地址、全局控制等能力时用 `AudioPlayer`

## 代码演示

### 基础用法

默认使用 `progress` 预设（进度条 + 时间 + 播放按钮，纵向布局）：

<code src="./demo/basic.tsx"></code>

### 二种预设

<code src="./demo/presets.tsx"></code>

### 自由组装（`type="none"`）

<code src="./demo/custom.tsx"></code>

### 完全自定义 UI（`useAudioContext` + `useAudioSelector`）

<code src="./demo/use-audio-context.tsx"></code>

> `useAudioContext` **不提供** `currentTime` / `buffered` / `seeking` / `buffering` / `seekable`（已抽离到独立高频 store）以及 `paused`（等价于 `!playing`）与 `internalRefs`（引擎内部联动 ref）：
>
> - 需要实时进度 / 缓冲 / 拖拽状态 → 用 `useAudioSelector((s) => s.currentTime)` 等精准订阅（高频更新只重渲染当前组件）；
> - 需要全量状态（含 `src` / `paused` 等）→ 直接用 [`useAudio`](../../hooks/useAudio/README.md)。

### 媒体事件监听（`onMediaEvent`）

底层媒体事件统一通过 `onMediaEvent` 监听，如播放结束 `ended`、缓冲 `waiting` / `playing`、拖拽 `seeking` / `seeked`、切源 `srcchange`、错误 `error` 等：

<code src="./demo/on-ended.tsx"></code>

## API

### Props（`AudioProps`）

`AudioProps` 继承底层 [`IAudioPlayerProps`](../../types/audio/audio-player.ts)（除 `src`），并追加 UI 相关配置：

| 参数                | 说明                                                                                                                                                                                                                                          | 类型                                           | 默认值       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------ |
| `src`               | 音频地址；变化时自动切换音源（同 `useAudio` 的 `src`）                                                                                                                                                                                        | `string`                                       | **必填**     |
| `type`              | 预设布局；移动端提供 `progress`（默认）/ `icon`；`controls` 兼容保留（渲染同 `progress`）；`none` 只渲染 `children`                                                                                                                           | `"progress" \| "controls" \| "icon" \| "none"` | `"progress"` |
| `className`         | 追加到容器 `.music-kit-mobile-audio-preset-container` 的类名                                                                                                                                                                                  | `string`                                       | -            |
| `style`             | 容器内联样式                                                                                                                                                                                                                                  | `React.CSSProperties`                          | -            |
| `children`          | 在预设之后追加的内容；`type="none"` 时为唯一内容                                                                                                                                                                                              | `React.ReactNode`                              | -            |
| `h5`                | 透传底层：`<audio>` 标签模式                                                                                                                                                                                                                  | `boolean`                                      | `false`      |
| `crossOrigin`       | 透传底层：跨域模式（频谱分析需 `anonymous` + 服务器 CORS）                                                                                                                                                                                    | `"" \| "anonymous" \| "use-credentials"`       | -            |
| `autoPlay`          | 透传底层：自动播放（受浏览器策略限制）                                                                                                                                                                                                        | `boolean`                                      | `false`      |
| `loop`              | 透传底层：循环播放                                                                                                                                                                                                                            | `boolean`                                      | `false`      |
| `preload`           | 透传底层：预加载策略                                                                                                                                                                                                                          | `"none" \| "metadata" \| "auto"`               | `"auto"`     |
| `volume`            | 透传底层：初始音量（0 ~ 1）                                                                                                                                                                                                                   | `number`                                       | `1`          |
| `muted`             | 透传底层：初始静音                                                                                                                                                                                                                            | `boolean`                                      | `false`      |
| `playbackRate`      | 透传底层：初始倍速（0.25 ~ 4）                                                                                                                                                                                                                | `number`                                       | `1`          |
| `preservesPitch`    | 透传底层：变速是否保持音调                                                                                                                                                                                                                    | `boolean`                                      | `true`       |
| `sourceType`        | 透传底层：源类型策略；`auto` 会按 `.m3u8` 自动选择 HLS 适配器                                                                                                                                                                                 | `"auto" \| "native" \| "hls"`                  | `"auto"`     |
| `sourceAdapter`     | 透传底层：自定义源适配器（优先于 `sourceType`）                                                                                                                                                                                               | `SourceAdapter`                                | -            |
| `liveEdgeThreshold` | 透传底层：距直播边缘多少秒内视为 `isAtLiveEdge`                                                                                                                                                                                               | `number`                                       | `5`          |
| `onMediaEvent`      | 透传底层：底层媒体事件回调（`play` / `pause` / `ended` / `waiting` / `playing` / `seeking` / `seeked` / `canplay` / `emptied` / `durationchange` / `volumechange` / `ratechange` / `srcchange` / `error`）——**错误统一走其中的 `error` 事件** | `(event: MediaEvent) => void`                  | -            |
| `onTimeUpdate`      | 透传底层：播放进度回调（秒）                                                                                                                                                                                                                  | `(time: number) => void`                       | -            |

### 类型定义

```ts
import type { BufferedRange, IAudioPlayerProps } from 'react-music-kit';

export type AudioType = 'progress' | 'controls' | 'icon' | 'none';

export interface AudioProps extends Omit<IAudioPlayerProps, 'src'> {
  /** 音频地址，映射到 useAudio 的 src */
  src: string;
  /** 展示形式，默认 "progress" */
  type?: AudioType;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

/** 高频字段（抽离进独立迷你 store，通过 useAudioSelector 订阅） */
export interface AudioStoreState {
  currentTime: number;
  buffered: BufferedRange[];
  seeking: boolean;
  buffering: boolean;
  seekable: BufferedRange[];
}
```

#### 子组件 Props 类型

```ts
export interface PlayButtonProps {
  className?: string;
}
export interface ProgressBarProps {
  className?: string;
  style?: React.CSSProperties;
}
export interface TimeDisplayProps {
  className?: string;
  /** 左右分栏展示（配合 TimeDisplay.CurrentTime / TimeDisplay.Duration 使用），默认 false */
  split?: boolean;
  children?: React.ReactNode;
}
export interface TimePartProps {
  className?: string;
}
export interface MuteButtonProps {
  className?: string;
}
```

### 内置子组件

所有子组件都必须在 `<Audio>` 内部使用（依赖 `AudioContext`），也可以脱离预设单独组合。它们统一挂在 `Audio` 命名空间上：

```tsx | pure
<Audio.PlayButton />
<Audio.ProgressBar />
<Audio.TimeDisplay split>
  <Audio.TimeDisplay.CurrentTime />
  <Audio.TimeDisplay.Duration />
</Audio.TimeDisplay>
<Audio.MuteButton />
```

| 子组件        | 说明                                                                                                                                                                   | 类型                                                                                                       | 默认值 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------ |
| `PlayButton`  | 播放/暂停按钮（走 `togglePlay`）；未就绪（`!isReady && !isLive`）时带 `disabled` 样式                                                                                  | `React.FC<PlayButtonProps>`                                                                                | -      |
| `ProgressBar` | 进度条（基于共享 `ProgressSlider`，`antd-mobile` Slider）：高频进度/缓冲/拖拽状态用 `useAudioSelector` 精准订阅；拖动显示预览、抬起 `seek` 定位；直播流渲染 `LiveIcon` | `React.FC<ProgressBarProps>`                                                                               | -      |
| `TimeDisplay` | 时间展示复合组件：`split` 分栏 + `CurrentTime` / `Duration` 子组件；`currentTime` 经 `useAudioSelector` 订阅；直播流渲染 `LiveIcon`                                    | `React.FC<TimeDisplayProps> & { CurrentTime: React.FC<TimePartProps>; Duration: React.FC<TimePartProps> }` | -      |
| `MuteButton`  | 静音切换：图标按 `muted \| volume <= 0` 判定静音态，点击调用 `toggleMute` 切换元素静音                                                                                 | `React.FC<MuteButtonProps>`                                                                                | -      |

> 高频更新不穿透组件树：`ProgressBar` / `TimeDisplay` 通过 `useAudioSelector` 直接订阅高频 store，`timeupdate` / `progress` 等高频变化只触发这两个组件自身重渲染，外层 `Audio` 与其子树不参与。
>
> 移动端未提供 `VolumeControl` / `PlaybackRateControl`：音量与倍速通过 `useAudioContext()` 返回的 `setVolume` / `setPlaybackRate` 自行接入，或使用 [`AudioPlayer`](../AudioPlayer/README.md) 的完整控制条。

### Hooks

```ts
import {
  useAudioContext,
  useAudioSelector,
} from 'react-music-kit/mobile/Audio';
// 或从子路径同时引入组件与类型：
// import { Audio, useAudioContext, useAudioSelector } from 'react-music-kit/mobile/Audio';
// import type { AudioContextValue, AudioProps, AudioStoreState } from 'react-music-kit/mobile/Audio';

const ctx = useAudioContext();
const currentTime = useAudioSelector((s) => s.currentTime);
```

| Hook                         | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 类型                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `useAudioContext()`          | 读取 `Audio` 的低频状态与操作。状态：`playing` / `duration` / `isReady` / `isLive` / `isAtLiveEdge` / `canSeek` / `muted` / `volume` / `playbackRate` / `ended` / `audioEl` / `preservesPitch`；操作：`play` / `pause` / `togglePlay` / `seek` / `fastSeek` / `setAudioSrc` / `setVolume` / `setPlaybackRate` / `setPreservesPitch` / `mute` / `unmute` / `toggleMute` / `seekToLiveEdge` / `reloadSource`；配置：`store` / `type` / `src`。未包裹在 `<Audio>` 内会抛错 | `() => AudioContextValue`                           |
| `useAudioSelector(selector)` | 精准订阅高频 store 字段。可选字段：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable`；用法：`const currentTime = useAudioSelector((s) => s.currentTime);`                                                                                                                                                                                                                                                                                               | `<T>(selector: (state: AudioStoreState) => T) => T` |

### 预设布局

| type       | 组合                                                                        |
| ---------- | --------------------------------------------------------------------------- |
| `progress` | `ProgressBar` + `TimeDisplay`（split 分栏）+ `PlayButton`（默认，纵向布局） |
| `controls` | 兼容保留：渲染与 `progress` 相同布局                                        |
| `icon`     | `PlayButton`                                                                |
| `none`     | 仅渲染 `children`；未传 `children` 时为空容器                               |

## 说明

### 目录结构

| 文件                                                       | 职责                                                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [index.tsx](index.tsx)                                     | 组件主体：调用 `useAudio`、抽离高频状态进独立 store、组装 Context、渲染预设 / children、挂载子组件    |
| [context.ts](context.ts)                                   | `AudioContext` + `useAudioContext`（低频状态与操作）+ `useAudioSelector`（高频精准订阅）              |
| [types.ts](types.ts)                                       | `AudioProps` / `AudioType` / `AudioStoreState` / `AudioContextValue` 类型定义                         |
| [utils/audioStore.ts](utils/audioStore.ts)                 | 迷你高频 store：基于 `zustand/vanilla` 的 `createStore`（`getState` / `setState` / `subscribe`）      |
| [presets/ProgressPreset.tsx](presets/ProgressPreset.tsx)   | `progress` 预设：进度条 + 时间 + 播放按钮（纵向布局）                                                 |
| [presets/IconPreset.tsx](presets/IconPreset.tsx)           | `icon` 预设：仅播放按钮                                                                               |
| [parts/PlayButton.tsx](parts/PlayButton.tsx)               | 播放/暂停按钮（`togglePlay`）                                                                         |
| [parts/ProgressBar/index.tsx](parts/ProgressBar/index.tsx) | 进度条 + 缓冲条：`useAudioSelector` 高频订阅、共享 `ProgressSlider`（`antd-mobile` Slider）、直播图标 |
| [parts/TimeDisplay/index.tsx](parts/TimeDisplay/index.tsx) | 时间展示复合组件：`split` 分栏 + `CurrentTime` / `Duration` 子组件                                    |
| [parts/MuteButton.tsx](parts/MuteButton.tsx)               | 静音按钮（`toggleMute` 切换）                                                                         |
| [parts/LiveIcon.tsx](parts/LiveIcon.tsx)                   | 直播标识 SVG                                                                                          |
| [index.less](index.less) / [preset.less](preset.less)      | 组件与预设样式（引入组件自动生效）                                                                    |

### 使用场景

1. **移动端单曲 / BGM / 提示音**：一行 `<Audio src=... />` 即可，无需全局 store。
2. **移动端现成控制条**：`type="progress"` 开箱即用。
3. **自由编排布局**：`type="none"` + 子组件组合，或完全自定义组件 + `useAudioContext` / `useAudioSelector`。
4. **直播流**：直接传直播地址，进度条 / 播放按钮自动适配直播语义。
5. **与底层能力衔接**：`AudioVisualizer` 可消费 `useAudioContext().audioEl` 做频谱；需要播放列表 / 播放模式 / 取播放地址能力的场景请用 [AudioPlayer](../AudioPlayer/README.md)。
6. **低频 UI 或回调式集成**：通过 `onTimeUpdate` 回调与外部系统联动

### 注意事项

- **依赖 `antd-mobile`**：移动端组件 UI 基于 `antd-mobile`（peerDependency），使用 `react-music-kit/mobile` 前请安装。
- **每个 `Audio` 实例一个音频元素**：内部调用 `useAudio`，每次挂载都会创建一个独立的 `<audio>`；卸载即销毁，不要在高频挂载的列表项中滥用。
- **`src` 必填**：与 `useAudio` 一致，`src` 变化会自动切源；置空会停止并重置状态。
- **高频字段走 `useAudioSelector`**：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable` 不通过 Context 提供——自定义 UI 请用 `useAudioSelector` 精准订阅，或复用 `Audio.ProgressBar` / `Audio.TimeDisplay`；需要全量状态时直接用 [`useAudio`](../../hooks/useAudio/README.md)。
- **`useAudioSelector` 的 selector 必须返回稳定值**：返回基本类型或稳定引用；不要在 selector 里新建对象/数组。
- **`type="none"` 仅渲染 `children`**：未传 `children` 时为空容器，不会自动回退为 `progress` 预设。
- **移动端无音量 / 倍速子组件**：`VolumeControl` / `PlaybackRateControl` 为 PC 专属；移动端用 `useAudioContext()` 的 `setVolume` / `setPlaybackRate` 自行接入。
- **样式自动引入**：`index.tsx` 已 import `styles/variables.less` / `index.less` / `preset.less`，引入组件即带样式。
- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为，通常需要用户手势；`preload` 与 `autoPlay` 的协同规则见 [useAudio 文档](../../hooks/useAudio/README.md)。
