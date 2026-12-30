---
title: Audio 音频组件
order: 1
nav:
  title: PC
  order: 1
group:
  title: 播放器
  order: 1

mobile: false
---

# Audio 音频组件

## 何时使用

`Audio` 是**无业务依赖的通用音频 UI 组件**，是对底层 [`useAudio`](../../hooks/useAudio/README.md) Hook 的「可组合 UI 封装」。一个组件即可完成「创建音频元素 + 播放控制 + 进度展示 + 音量/倍速 + 预设布局」，所有播放能力仍然来自 `useAudio`。

- **内置预设布局**：`progress`（进度条版，默认）/ `controls`（完整控制栏）/ `icon`（仅播放按钮），以及 `type="none"` 自由组装
- **完全自定义**：`type="none"` + `children` 自由组装；也可以在使用预设的基础上追加自定义内容
- **组合式子组件**：`Audio.PlayButton` / `Audio.ProgressBar` / `Audio.TimeDisplay` / `Audio.VolumeControl` / `Audio.PlaybackRateControl` / `Audio.MuteButton`，可单独取用
- **高频状态精准订阅**：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable` 抽离到独立的**迷你高频 store**，通过 `useAudioSelector(selector)`（基于 zustand `useStore` / `useSyncExternalStore`）精准订阅——高频更新只重渲染订阅了对应字段的子组件，整棵子树不受影响
- **直播流适配**：`isLive` 时进度条 / 时间展示渲染直播图标，倍速选择器禁用（「直播不支持倍速」）
- **独立无全局 store**：组件内部自己持有音频元素，不依赖任何全局状态，适合单曲 / BGM / 提示音 / 直播等场景
- **与 [AudioPlayer](../AudioPlayer/README.md) 的分工**：`Audio` 面向单个音源，不管播放列表与业务；需要列表、播放模式、取播放地址、全局控制等能力时用 `AudioPlayer`

## 代码演示

### 基础用法

默认使用 `progress` 预设（播放按钮 + 进度条 + 时间 + 静音）：

<code src="./demo/basic.tsx"></code>

### 三种预设

<code src="./demo/presets.tsx"></code>

### 自由组装（`type="none"`）

<code src="./demo/custom.tsx"></code>

### 预设 + 追加内容

`children` 会追加在预设之后，可以给预设补一个倍速入口，而不必自己重排布局：

<code src="./demo/preset-extra.tsx"></code>

### 预设 + 自定义播放速度

`Audio.PlaybackRateControl` 支持 `options` 自定义倍速列表（如只保留「1 倍 / 1.5 倍」），不传时使用内置默认档位：

<code src="./demo/preset-extra-playback-rate-options.tsx"></code>

### 完全自定义 UI（`useAudioContext` + `useAudioSelector`）

<code src="./demo/use-audio-context.tsx"></code>

> `useAudioContext` **不提供** `currentTime` / `buffered` / `seeking` / `buffering` / `seekable`（已抽离到独立高频 store）以及 `paused`（等价于 `!playing`）与 `internalRefs`（引擎内部联动 ref）：
>
> - 需要实时进度 / 缓冲 / 拖拽状态 → 用 `useAudioSelector((s) => s.currentTime)` 等精准订阅（高频更新只重渲染当前组件）；
> - 需要全量状态（含 `src` / `paused` 等）→ 直接用 [`useAudio`](../../hooks/useAudio/README.md)。

### 媒体事件监听（`onMediaEvent`）

底层媒体事件统一通过 `onMediaEvent` 监听，如播放结束 `ended`、缓冲 `waiting` / `playing`、拖拽 `seeking` / `seeked`、切源 `srcchange`、错误 `error` 等：

<code src="./demo/on-ended.tsx"></code>

### 直播流适配（`isLive`）

<code src="./demo/live.tsx"></code>

直播流（`isLive`）下 `ProgressBar` / `TimeDisplay` 渲染 `LiveIcon`，`PlaybackRateControl` 禁用（title 提示「直播不支持倍速」），`PlayButton` 的禁用判定为 `!isReady && !isLive`（直播流不受 `isReady` 限制）。`.m3u8` 地址会被底层自动识别并走 HLS 适配器（依赖 `hls.js` 或浏览器原生 HLS 支持）。

## API

### Props（`AudioProps`）

`AudioProps` 继承底层 [`IAudioPlayerProps`](../../types/audio/audio-player.ts)（除 `src`），并追加 UI 相关配置：

| 参数                | 说明                                                                                                                                                                                                                                          | 类型                                           | 默认值       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------ |
| `src`               | 音频地址；变化时自动切换音源（同 `useAudio` 的 `src`）                                                                                                                                                                                        | `string`                                       | **必填**     |
| `type`              | 预设布局；`"none"` 时只渲染 `children`（未传 `children` 时为空容器，不会回退预设）                                                                                                                                                            | `"progress" \| "controls" \| "icon" \| "none"` | `"progress"` |
| `className`         | 追加到容器 `.audio-preset-container` 的类名                                                                                                                                                                                                   | `string`                                       | -            |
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
}
export interface VolumeControlProps {
  className?: string;
  /** 排列方向，默认 "horizontal" */
  orientation?: 'horizontal' | 'vertical';
}
/** 倍速选项 */
export interface PlaybackRateOption {
  label?: string;
  value: number;
}
export interface PlaybackRateControlProps {
  className?: string;
  /** 自定义倍速列表（不传使用内置默认 0.5× ~ 2×）；非法项会被过滤、超范围项会被钳制并排序 */
  options?: PlaybackRateOption[];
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
<Audio.TimeDisplay />
<Audio.VolumeControl />
<Audio.PlaybackRateControl />
<Audio.MuteButton />
```

| 子组件                | 说明                                                                                                                                                                                                  | 类型                                 | 默认值 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------ |
| `PlayButton`          | 播放/暂停按钮（走 `togglePlay`）；未就绪（`!isReady && !isLive`）时带 `disabled` 样式                                                                                                                 | `React.FC<PlayButtonProps>`          | -      |
| `ProgressBar`         | 进度条（顶层 `Slider` + 底层 `Progress` **缓冲条**）：高频进度/缓冲/拖拽状态用 `useAudioSelector` 精准订阅；拖动显示预览、抬起 `seek` 定位，`seeking` 结束自动清预览（防闪动）；直播流渲染 `LiveIcon` | `React.FC<ProgressBarProps>`         | -      |
| `TimeDisplay`         | 当前时间 / 总时长（`formatSeconds`，`mm:ss`，超 1 小时自动 `hh:mm:ss`）；`currentTime` 经 `useAudioSelector` 订阅；直播流渲染 `LiveIcon`                                                              | `React.FC<TimeDisplayProps>`         | -      |
| `VolumeControl`       | 静音按钮 + 音量滑块：拖动期间只更新内部状态，抬起才调用 `setVolume`；`orientation: "vertical"` 时滑块收纳进 Popover（hover 弹出）                                                                     | `React.FC<VolumeControlProps>`       | -      |
| `PlaybackRateControl` | 倍速下拉：内置 0.5× / 0.75× / 1× / 1.25× / 1.5× / 2×，支持 `options` 自定义倍速列表（非法项过滤、超范围钳制、自动排序）；**直播流（`isLive`）禁用**（title 提示「直播不支持倍速」）                   | `React.FC<PlaybackRateControlProps>` | -      |
| `MuteButton`          | 静音切换：图标按 `muted \| volume <= 0` 判定静音态，点击调用 `toggleMute` 切换元素静音                                                                                                                | `React.FC<MuteButtonProps>`          | -      |

> 高频更新不穿透组件树：`ProgressBar` / `TimeDisplay` 通过 `useAudioSelector` 直接订阅高频 store，`timeupdate` / `progress` 等高频变化只触发这两个组件自身重渲染，外层 `Audio` 与其子树不参与。

### Hooks

```ts
import { useAudioContext, useAudioSelector } from 'react-music-kit/pc/Audio';
// 或从子路径同时引入组件与类型：
// import { Audio, useAudioContext, useAudioSelector } from 'react-music-kit/pc/Audio';
// import type { AudioContextValue, AudioProps, AudioStoreState } from 'react-music-kit/pc/Audio';

const ctx = useAudioContext();
const currentTime = useAudioSelector((s) => s.currentTime);
```

| Hook                         | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 类型                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `useAudioContext()`          | 读取 `Audio` 的低频状态与操作。状态：`playing` / `duration` / `isReady` / `isLive` / `isAtLiveEdge` / `canSeek` / `muted` / `volume` / `playbackRate` / `ended` / `audioEl` / `preservesPitch`；操作：`play` / `pause` / `togglePlay` / `seek` / `fastSeek` / `setAudioSrc` / `setVolume` / `setPlaybackRate` / `setPreservesPitch` / `mute` / `unmute` / `toggleMute` / `seekToLiveEdge` / `reloadSource`；配置：`store` / `type` / `src`。未包裹在 `<Audio>` 内会抛错 | `() => AudioContextValue`                           |
| `useAudioSelector(selector)` | 精准订阅高频 store 字段。可选字段：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable`；用法：`const currentTime = useAudioSelector((s) => s.currentTime);`                                                                                                                                                                                                                                                                                               | `<T>(selector: (state: AudioStoreState) => T) => T` |

#### `AudioContextValue` 类型

```ts
import type { IAudioPlayerReturnProps } from 'react-music-kit';
import type { AudioStoreState, AudioType } from 'react-music-kit/pc/Audio';

export interface AudioContextValue extends Omit<
  IAudioPlayerReturnProps,
  | 'internalRefs' // 内部联动 Ref，仅限引擎层使用
  | 'currentTime' // 高频状态，改用 useAudioSelector 订阅
  | 'buffered'
  | 'seekable'
  | 'seeking'
  | 'buffering'
  | 'paused' // 等价于 !playing
> {
  /** 高频状态迷你 store（zustand vanilla store） */
  store: {
    getState: () => AudioStoreState;
    setState: (
      partial:
        | Partial<AudioStoreState>
        | ((state: AudioStoreState) => Partial<AudioStoreState>),
    ) => void;
    subscribe: (
      listener: (state: AudioStoreState, prevState: AudioStoreState) => void,
    ) => () => void;
  };
  /** 当前预设类型 */
  type: AudioType;
  /** 当前音频地址 */
  src: string;
}
```

### 预设布局

| type       | 组合                                                                                   |
| ---------- | -------------------------------------------------------------------------------------- |
| `progress` | `PlayButton` + `ProgressBar` + `TimeDisplay` + `MuteButton`（默认）                    |
| `controls` | `PlayButton` + `ProgressBar` + `TimeDisplay` + `VolumeControl` + `PlaybackRateControl` |
| `icon`     | `PlayButton`                                                                           |
| `none`     | 仅渲染 `children`；未传 `children` 时为空容器                                          |

## 说明

### 核心机制

#### 1. Hook 与 UI 的桥接（[index.tsx](index.tsx)）

```
<Audio {...props} />
   │ useAudio({ ...hookProps, src })   ← 创建音频元素、绑定媒体事件、提供状态与操作
   ▼
高频状态抽离（不进 Context）：currentTime / buffered / seeking / buffering / seekable
   → 惰性初始化 createAudioStore() 创建迷你 store → useAudioSelector 精准订阅
   ▼
AudioContext.Provider value = {
  低频状态: playing / duration / isReady / isLive / isAtLiveEdge / canSeek / muted / volume / playbackRate / ended / audioEl / preservesPitch
  操作: play / pause / togglePlay / seek / fastSeek / setAudioSrc / setVolume / setPlaybackRate / setPreservesPitch / mute / unmute / toggleMute / seekToLiveEdge / reloadSource
  配置: store（高频 store 实例） / type / src
}
   ├─ 预设（Progress / Controls / Icon）
   └─ children（自定义 UI，通过 useAudioContext / useAudioSelector 读取）
```

- **Context 剔除**：五个高频字段（`currentTime` / `buffered` / `seeking` / `buffering` / `seekable`）+ `paused`（`!playing` 即可）+ `internalRefs`（引擎内部联动 ref，防业务侧篡改）；
- Context value 用 `useMemo` 包装（依赖低频状态与稳定操作），高频更新不改变 Context 引用；
- 高频 store 用 `useState(() => createAudioStore(...))` 惰性创建一次，effect 中将最新的 `currentTime` / `buffered` / `seeking` / `buffering` / `seekable` 同步进 store；
- 子组件通过 `useAudioContext` 取值（未包裹在 `Audio` 内抛错）、`useAudioSelector` 订阅高频字段。

#### 2. 高频状态精准订阅（`useAudioSelector`，[context.ts](context.ts)）

`useAudioSelector(selector)` 基于 zustand 的 `useStore`（底层 `useSyncExternalStore`）+ 迷你 [audioStore](utils/audioStore.ts)：

- **精准渲染**：`currentTime` 每次 `timeupdate` 变化只通知订阅了它的组件（`ProgressBar` / `TimeDisplay` 自身重渲染），外层 `Audio` 与其他兄弟子组件零参与；
- **用法**：`const currentTime = useAudioSelector((s) => s.currentTime);`（可选字段：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable`）；
- 注意 selector 的返回值需是稳定引用或基本类型（避免每次返回新对象 / 数组，否则会触发不必要的重渲染甚至循环更新）。

#### 3. 进度条：缓冲条与防闪动（[ProgressBar](parts/ProgressBar/index.tsx)）

- 进度 / 缓冲 / 拖拽状态全部来自 `useAudioSelector` 精准订阅；
- **缓冲条**：`bufferedPercent = 最后一个缓冲区间 end ÷ duration`（`useMemo`，钳制 0~100），渲染在底层 Ant Design `Progress`（3px 灰条）；顶层 `Slider` 负责交互；
- **防闪动**：抬起只调用 `seek(targetTime)`，`previewTime` 的清理完全交给 `seeking` 状态（`!seeking` 时清空，恢复跟随播放进度），不再使用定时器兜底——避免定时器与 `seeked` 事件竞争造成闪动；
- 直播流（`isLive`）下渲染 `LiveIcon`，不渲染进度条；非直播时通过 Context 的 `canSeek` 控制是否响应交互。

#### 4. 拖动 / 提交分离

- 进度条：`onChange` 只更新 `previewTime`（预览），`onChangeComplete` 才调用 `seek`；
- 音量：`VolumeControl` 内部维护 `innerVolume`，拖动期间不写回外部（避免高频更新），`onChangeComplete` 才调用 `setVolume`；
- 静音：`MuteButton` 按 `muted || volume <= 0` 统一判定静音态，点击调用 `toggleMute` 切换元素静音。

#### 5. 直播流适配

- `ProgressBar` / `TimeDisplay` 在 `isLive` 时渲染 `LiveIcon`；
- `PlaybackRateControl` 在 `isLive` 时整体禁用（`disabled` 样式 + title「直播不支持倍速」），点击倍速项不生效；
- `PlayButton` 的禁用逻辑为 `!isReady && !isLive`（直播流不受 `isReady` 限制）。

#### 7. 预设与 children

`type` 决定预设；`children` 永远渲染在预设之后。`type="none"` 时直接渲染 `children`（完全不渲染预设）；未传 `children` 时得到空容器。

### 目录结构

| 文件                                                                                           | 职责                                                                                                                     |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [index.tsx](index.tsx)                                                                         | 组件主体：调用 `useAudio`、抽离高频状态进独立 store、组装 Context、渲染预设 / children、挂载子组件                       |
| [context.ts](context.ts)                                                                       | `AudioContext` + `useAudioContext`（低频状态与操作）+ `useAudioSelector`（高频精准订阅）                                 |
| [types.ts](types.ts)                                                                           | `AudioProps` / `AudioType` / `AudioStoreState` / `AudioContextValue` 类型定义                                            |
| [utils/audioStore.ts](utils/audioStore.ts)                                                     | 迷你高频 store：基于 `zustand/vanilla` 的 `createStore`（`getState` / `setState` / `subscribe`）                         |
| [presets/ProgressPreset.tsx](presets/ProgressPreset.tsx)                                       | `progress` 预设：播放 + 进度 + 时间 + 静音                                                                               |
| [presets/ControlsPreset.tsx](presets/ControlsPreset.tsx)                                       | `controls` 预设：播放 + 进度 + 时间 + 音量 + 倍速                                                                        |
| [presets/IconPreset.tsx](presets/IconPreset.tsx)                                               | `icon` 预设：仅播放按钮                                                                                                  |
| [parts/PlayButton.tsx](parts/PlayButton.tsx)                                                   | 播放/暂停按钮（`togglePlay`）                                                                                            |
| [parts/ProgressBar/index.tsx](parts/ProgressBar/index.tsx)                                     | 进度条 + 缓冲条：`useAudioSelector` 高频订阅、缓冲百分比 `useMemo`、`seeking` 结束清预览、直播图标                       |
| [parts/TimeDisplay.tsx](parts/TimeDisplay.tsx)                                                 | 时间展示：`useAudioSelector` 订阅 `currentTime`                                                                          |
| [parts/VolumeControl.tsx](parts/VolumeControl.tsx)                                             | 音量滑块 + 静音按钮薄封装：从 Context 取状态，复用 `_internal/VolumeControl`（`orientation` 支持水平/垂直 Popover 模式） |
| [parts/PlaybackRateControl.tsx](parts/PlaybackRateControl.tsx)                                 | 倍速选择器薄封装：从 Context 取倍速，复用 `_internal/PlaybackRateControl`（支持 `options` 自定义档位；直播禁用）         |
| [parts/MuteButton.tsx](parts/MuteButton.tsx)                                                   | 静音按钮（`toggleMute` 切换）                                                                                            |
| [parts/LiveIcon.tsx](parts/LiveIcon.tsx)                                                       | 直播标识 SVG                                                                                                             |
| [../../shared/_internal/pc/PlaybackRateControl](../../shared/_internal/pc/PlaybackRateControl) | 共享倍速选择器实现（`PlaybackRateOption` / `DEFAULT_PLAYBACK_RATES` / 归一化校验）                                       |
| [../../shared/_internal/pc/VolumeControl](../../shared/_internal/pc/VolumeControl)             | 共享音量滑块实现（水平 / 垂直 Popover 两种形态）                                                                         |
| [../../shared/_internal/pc/ProgressSlider](../../shared/_internal/pc/ProgressSlider)           | 共享进度条实现（顶层 Slider + 底层缓冲 Progress）                                                                        |
| [index.less](index.less) / [preset.less](preset.less)                                          | 组件与预设样式（引入组件自动生效）                                                                                       |

### 使用场景

1. **单曲 / BGM / 提示音**：一行 `<Audio src=... />` 即可，无需全局 store。
2. **需要现成控制栏**：`type="progress"` / `type="controls"` 开箱即用。
3. **自由编排布局**：`type="none"` + 子组件组合，或完全自定义组件 + `useAudioContext` / `useAudioSelector`。
4. **直播流**：直接传直播地址，进度条 / 倍速 / 播放按钮自动适配直播语义。
5. **与底层能力衔接**：`AudioVisualizer` 可消费 `useAudioContext().audioEl` 做频谱；需要播放列表 / 播放模式 / 取播放地址能力的场景请用 [AudioPlayer](../AudioPlayer/README.md)。
6. **低频 UI 或回调式集成**：通过 `onTimeUpdate` 回调与外部系统联动；

### 样式定制（CSS 变量 / 主题联动）

颜色、圆角、字号已收拢到全局 CSS 变量（[variables.less](../../styles/variables.less)），三级体系：

| 层级       | 前缀                        | 用途                                                                     |
| ---------- | --------------------------- | ------------------------------------------------------------------------ |
| 调色板     | `--music-kit-color-*`       | 基础色，业务一般不需要直接改                                             |
| **语义层** | `--music-kit-*`             | **主题定制入口**（primary / bg / text / border / radius / font-size 等） |
| 组件层     | `--lyric-*` / `--karaoke-*` | 歌词类组件微调                                                           |

- **内置暗色主题**：根节点挂 `data-theme="dark"` 即生效（如 `<html data-theme="dark">`）；
- **业务换肤**：覆盖语义层变量即可，本组件（如禁用态颜色引用 `--music-kit-text-secondary`）自动跟随；
- 完整说明见 [AudioPlayer 主题定制](../../pc/components/AudioPlayer/README.md)（`Audio` 与 `AudioPlayer` 共用同一套变量体系）。

### 注意事项

- **每个 `Audio` 实例一个音频元素**：内部调用 `useAudio`，每次挂载都会创建一个独立的 `<audio>`；卸载即销毁，不要在高频挂载的列表项中滥用。
- **`src` 必填**：与 `useAudio` 一致，`src` 变化会自动切源；置空会停止并重置状态。
- **高频字段走 `useAudioSelector`**：`currentTime` / `buffered` / `seeking` / `buffering` / `seekable` 不通过 Context 提供——自定义 UI 请用 `useAudioSelector` 精准订阅，或复用 `Audio.ProgressBar` / `Audio.TimeDisplay`；需要全量状态时直接用 [`useAudio`](../../hooks/useAudio/README.md)。
- **`useAudioSelector` 的 selector 必须返回稳定值**：返回基本类型或稳定引用；不要在 selector 里新建对象/数组。
- **拖拽解锁依赖 `seeking` 状态**：抬起后若底层未产生实际 seek（如点击进度条原位置，`seeking` 不变化），预览态不会被清理、进度停留在预览值。这是「防闪动」设计的取舍。
- **`type="none"` 仅渲染 `children`**：未传 `children` 时为空容器，不会自动回退为 `progress` 预设。
- **静音与音量的关系**：`MuteButton` 调用 `toggleMute` 切换元素的 `muted` 状态；`VolumeControl` 滑块调用 `setVolume`（音量 > 0 时会自动解除静音）；图标按 `muted || volume <= 0` 判定。
- **样式自动引入**：`index.tsx` 已 import `styles/variables.less` / `index.less` / `preset.less`，引入组件即带样式。
- **自动播放受浏览器策略限制**：`autoPlay` 是尽力而为，通常需要用户手势；`preload` 与 `autoPlay` 的协同规则见 [useAudio 文档](../../hooks/useAudio/README.md)。
