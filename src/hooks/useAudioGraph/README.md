---
title: useAudioGraph 音频图谱
order: 1
nav:
  title: Hooks
  order: 2
group:
  title: 业务层
  order: 3
mobile: false
---

# useAudioGraph 音频图谱

## 何时使用

`useAudioGraph` 是**基于 Web Audio API 的频谱分析 Hook**：把任意媒体元素（`<audio>` / `<video>`）接入 `AnalyserNode`，用 rAF 循环采样频率 / 波形数据，产出可供 Canvas 或状态渲染的频谱帧。

- 需要**频谱 / 波形数据**驱动 Canvas、音量电平、律动动画时使用本 Hook；
- 只需要现成的频谱绘制 UI 时，可直接使用 [`AudioVisualizer`](../../shared/components/AudioVisualizer/README.md)（内部基于本 Hook + 7 种绘制模式）；
- **数据输出双路径**：`onFrame` 回调（零拷贝直绘，60fps 不触发 React 重渲染）/ `setState` 降级路径（低频次返回 `frame` 状态）；
- **零重建调参**：`fftSize`、`smoothing`、灵敏度等配置动态同步，**不重建 AudioNode**，无断流 / 破音；
- **性能内建**：内存复用（buffer / frame 对象）、`minInterval` 限帧、暂停 / 页面隐藏自动停帧；
- **共享资源**：全局单例 `AudioContext` + 按元素缓存的 `MediaElementAudioSourceNode`；
- **定位**：数据采集层，负责「媒体元素 → 频谱数据」；可视化交给 [`AudioVisualizer`](../../shared/components/AudioVisualizer/README.md) 或自定义 Canvas 绘制；
- **接入来源**：`useAudio` 返回值、`useAudioPlayer` 返回值、[`AudioPlayer`](../../pc/components/AudioPlayer/README.md) physical store 中的 `audioEl` 均可作为 `mediaEl`（跨域音频需开启 `crossOrigin="anonymous"`）。

## 代码演示

### 基础用法（状态渲染）

不传 `onFrame` 时走 `setState` 降级路径，适合电平表等低频 UI，用 `stateUpdateInterval` 控制刷新间隔。

<code src="./demo/basic.tsx"></code>

### 高性能用法（`onFrame` 直绘 Canvas）

传入 `onFrame` 后内部不再 `setState`，可实现零 React 重渲染的 60fps 频谱绘制。

<code src="./demo/canvas.tsx"></code>

### 动态调参（不重建节点）

`fftSize`、`smoothing`、灵敏度等配置运行时可调，内部只更新 `AnalyserNode` 属性，不重建节点、不断流。

<code src="./demo/dynamic.tsx"></code>

### 配合 AudioVisualizer

把 `useAudio` 的 `audioEl` 交给 [`AudioVisualizer`](../../shared/components/AudioVisualizer/README.md) 即可使用内置的 7 种频谱绘制模式。

<code src="./demo/with-visualizer.tsx"></code>

## API

### 参数

| 参数      | 类型                       | 说明                                                                            |
| --------- | -------------------------- | ------------------------------------------------------------------------------- |
| `mediaEl` | `HTMLMediaElement \| null` | 任意媒体元素（audio 或 video），均可作为 Web Audio 源；传 `null` 时清空分析状态 |

### `options`（`SpectrumOptions`，全部可选）

| 选项                  | 类型                             | 默认值 | 说明                                                                |
| --------------------- | -------------------------------- | ------ | ------------------------------------------------------------------- |
| `fftSize`             | `number`                         | `256`  | FFT 大小，必须为 2 的幂（32 ~ 32768）；非法值归一化为 256           |
| `smoothing`           | `number`                         | `0.8`  | 平滑因子 0~1，越大越平滑（内部钳制到 0~1）                          |
| `minInterval`         | `number`                         | `0`    | 两次采样回调的最小间隔（ms），用于限制最大帧率                      |
| `pauseWhenPaused`     | `boolean`                        | `true` | 音频暂停时是否停止分析并释放 rAF（画面定格）                        |
| `enableWaveform`      | `boolean`                        | `true` | 是否采样波形数据（关闭可减少计算量）                                |
| `stateUpdateInterval` | `number`                         | `100`  | 未传 `onFrame` 时内部 setState 的降级渲染间隔（ms）                 |
| `peakDecay`           | `number`                         | `0.95` | 峰值回落速度，越小衰减越快                                          |
| `pauseWhenHidden`     | `boolean`                        | `true` | 页面不可见时暂停分析，节省 CPU / 电量                               |
| `minDecibels`         | `number`                         | `-90`  | 频谱灵敏度下限（dB）                                                |
| `maxDecibels`         | `number`                         | `-10`  | 频谱灵敏度上限（dB）                                                |
| `onFrame`             | `(frame: SpectrumFrame) => void` | -      | 每帧回调（受 `minInterval` 限制）；**传入后内部 setState 不再触发** |

> 行为类参数（`minInterval` / `pauseWhenPaused` / `enableWaveform` / `stateUpdateInterval` / `peakDecay` / `pauseWhenHidden`）通过 ref 动态读取，**不进入主 Effect 依赖**，运行时改变不会重建节点。

### 返回值（`SpectrumResult`）

| 字段            | 类型                   | 说明                                                                                                                                    |
| --------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `frame`         | `SpectrumFrame`        | 降级模式下的当前帧数据（无 `onFrame` 时按 `stateUpdateInterval` 更新；暂停 / 空源时为 `EMPTY_FRAME`）                                   |
| `analyser`      | `AnalyserNode \| null` | 底层分析节点实例，可自行读取或接入其他节点                                                                                              |
| `error`         | `string \| null`       | 错误信息（不支持 Web Audio / 建图过程异常等）；**跨域未配 CORS 时静默降级（`error` 为 `null`，无频谱但不静音）**，成功初始化后为 `null` |
| `contextState`  | `AudioContextState`    | 音频上下文状态：`running / suspended / closed`                                                                                          |
| `isInitialized` | `boolean`              | 是否已完成初始化（source → analyser 连接成功）                                                                                          |
| `isActive`      | `boolean`              | rAF 循环是否运行中（暂停 / 页面隐藏时为 `false`）                                                                                       |
| `resume`        | `() => Promise<void>`  | 手动唤醒音频上下文（**必须在用户手势中调用**，用于绕过自动播放策略）                                                                    |

### `SpectrumFrame`（帧数据）

| 字段        | 类型         | 说明                                                    |
| ----------- | ------------ | ------------------------------------------------------- |
| `frequency` | `Uint8Array` | 频域数据（0~255），长度 = `fftSize / 2`                 |
| `waveform`  | `Uint8Array` | 时域波形数据（0~255），关闭 `enableWaveform` 时为空数组 |
| `level`     | `number`     | 全局平均音量（0~1）                                     |
| `peak`      | `number`     | 峰值音量（0~1），带缓慢回落                             |
| `bass`      | `number`     | 低频能量（0~1，约前 10% 频率 bin）                      |
| `mid`       | `number`     | 中频能量（0~1，约 10% ~ 50% 频率 bin）                  |
| `treble`    | `number`     | 高频能量（0~1，约后 50% 频率 bin）                      |

### 类型定义

```ts
// 以下类型均从 react-music-kit/hooks 导出
export interface SpectrumOptions {
  fftSize?: number;
  smoothing?: number;
  minInterval?: number;
  pauseWhenPaused?: boolean;
  enableWaveform?: boolean;
  stateUpdateInterval?: number;
  peakDecay?: number;
  pauseWhenHidden?: boolean;
  minDecibels?: number;
  maxDecibels?: number;
  onFrame?: (frame: SpectrumFrame) => void;
}

export interface SpectrumResult {
  frame: SpectrumFrame;
  analyser: AnalyserNode | null;
  error: string | null;
  contextState: AudioContextState;
  isInitialized: boolean;
  isActive: boolean;
  resume: () => Promise<void>;
}

export interface SpectrumFrame {
  frequency: Uint8Array;
  waveform: Uint8Array;
  level: number;
  peak: number;
  bass: number;
  mid: number;
  treble: number;
}
```

### 目录结构

| 文件                       | 职责                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------ |
| [index.ts](index.ts)       | 主 Hook：节点初始化、rAF 采样循环、生命周期与动态调参                                |
| [types.ts](types.ts)       | `SpectrumFrame`（帧数据）/ `SpectrumOptions`（配置）/ `SpectrumResult`（返回值）类型 |
| [webAudio.ts](webAudio.ts) | 共享 `AudioContext` 单例、按元素缓存的 source 创建、`fftSize` 归一化                 |

## 说明

### 核心机制

#### 1. 共享 AudioContext 与 source 缓存（[webAudio.ts](webAudio.ts) / [webAudioGraph](../../utils/webAudioGraph.ts)）

- **`AudioContext` 全局单例**：所有实例共享一个上下文（`closed` 后自动重建），浏览器对单页上下文数量有限制；
- **source 必须缓存**：`createMediaElementSource()` 对同一元素**只能调用一次**，缓存放在 `WeakMap` 中，元素销毁自动回收；
- **共享主链路**：每个元素的音频图固定为「`source → gain（默认 1）→ destination`」且终身保持——`useAudioGraph` 的 AnalyserNode 从 `source` 分支连接（不动主链路），[`useMedia`](../useMedia/README.md) 的**淡入淡出（`enableFade`）操作同一个共享 gain**，两者**可同时开启、互不冲突**；
- 卸载时只断开 `source → analyser` 与 `analyser` 自身，**绝不动 `source → gain → destination` 主链路**，保证声音不断。

#### 2. 主 Effect 只依赖 `mediaEl`（[index.ts](index.ts)）

节点初始化 Effect 的依赖**只有 `mediaEl`**——调参（`fftSize` / `smoothing` / `minDecibels` / `maxDecibels`）走独立的动态同步 Effect，行为参数走 `optionsRef`，彻底杜绝「改个配置就断流重建」。

初始化链路：`getAudioContext()` → `getOrCreateSource(ctx, mediaEl)` → `createAnalyser()` → 初始配置 → `source.connect(analyser)` → 注册 `statechange`、`play` / `pause` / `ended`、`visibilitychange` 监听。

#### 3. rAF 采样循环（`tick`）

```text
每帧:
 1. minInterval 限帧（未到间隔则直接排下一帧）
 2. 检查 buffer 长度（fftSize 可能动态变化），复用 Uint8Array 内存
 3. getByteFrequencyData(frequency)  [+ getByteTimeDomainData(waveform)]
 4. 统计 level / peak / bass / mid / treble（bass=前10%bin，mid=10%~50%，treble=50%~100%）
 5. 峰值回落：新值更高直接更新，否则 peak *= peakDecay
 6. 复用 frame 对象内存：
    - 有 onFrame → 零拷贝直接回调（跳过 React）
    - 无 onFrame → 每 stateUpdateInterval 做 slice 拷贝后 setState
 7. 继续排下一帧
```

#### 4. 输出双路径

| 路径           | 触发条件       | 特点                                                                                                 |
| -------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| `onFrame` 回调 | 传入 `onFrame` | **零 React 渲染**，数组零拷贝直抛，推荐在此直接操作 Canvas / DOM                                     |
| `frame` 状态   | 未传 `onFrame` | 每 `stateUpdateInterval`（默认 100ms）`slice` 拷贝后 setState；拷贝是必须的，否则 React 感知不到变化 |

#### 5. 生命周期管理与暂停定格

- **播放 / 暂停**：`play` 事件 → 启动 rAF（顺带尝试 `ctx.resume()` 唤醒）；`pause` / `ended` → 若 `pauseWhenPaused` 则停帧、峰值清零（无 `onFrame` 时 `frame` 重置为 `EMPTY_FRAME`；有 `onFrame` 时不重置，画面自然定格在最后一帧）；
- **页面隐藏**：`pauseWhenHidden` 时 `visibilitychange` 到 `hidden` → 停帧；恢复可见且媒体仍在播 → 续帧；
- **初始状态**：挂载时媒体未暂停（或 `pauseWhenPaused = false`）则立即启动；
- **卸载**：置 `stopped` 标志、停 rAF、移除全部监听、断开 analyser 连接（保留 source → destination）。

#### 6. 错误处理

| 场景                     | 表现                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 环境不支持 Web Audio API | `error = "当前环境不支持 Web Audio API"`                                                                                                                      |
| 跨域未配置 CORS          | **静默降级**：`error` 保持 `null`、不创建图、无频谱数据（元素走原生输出，**不会静音**）；`loadedmetadata` 后自动重试判断（补上 `crossOrigin` 或切同源后恢复） |
| 其他初始化异常           | `error = e.message`（`analyser` 保持 `null`，rAF 不启动）                                                                                                     |

#### 7. 手动唤醒（`resume`）

受浏览器自动播放策略影响，`AudioContext` 初始常为 `suspended`。`play` 事件会自动尝试恢复；若仍失败（如没有任何用户手势），把 `resume` 绑到点击等用户手势上调用。

### 频谱参数与暂停语义

- **`fftSize`**：必须是 2 的幂（32 ~ 32768），传非法值会被 `normalizeFft` 归一化为 `256`；频率 bin 数量 = `fftSize / 2`，波形数据长度 = `fftSize`，越大频率分辨率越高、时域响应越慢；
- **`smoothing`**：内部钳制到 0~1，越大频谱过渡越平滑（但变化越滞后）；
- **`minDecibels` / `maxDecibels`**：调整频谱灵敏度范围，越小 / 越高的边界组合会让弱信号更明显或更收敛；
- **暂停定格**：默认 `pauseWhenPaused: true`。暂停即停帧——无 `onFrame` 时 `frame` 回到 `EMPTY_FRAME`（UI 记得做空态）；有 `onFrame` 时不再有新帧，Canvas 画面定格在最后一帧（如需清屏 / 淡出可在 `pauseWhenPaused: false` 或自行监听 `playing` 处理）；
- **帧率控制**：默认不限制（`minInterval = 0`，即跟屏幕刷新率）；移动端或性能敏感场景建议设置 `minInterval` 限帧。

### 使用场景

1. **频谱可视化**：`onFrame` + Canvas 直绘（本仓库 [`AudioVisualizer`](../../shared/components/AudioVisualizer/README.md) 即此模式）。
2. **音量指示 / 电平表**：用 `frame.level` / `frame.peak` 渲染简单 UI（`setState` 降级路径，配 `stateUpdateInterval` 控制刷新率）。
3. **律动 / 节拍驱动**：用 `frame.bass` 能量驱动动画（如背景缩放、灯光变化）。
4. **自定义节点图**：拿返回值里的 `analyser` 自行接入其他 Web Audio 节点。

### 注意事项

- **跨域与 CORS**：分析跨域音频必须给媒体元素设置 `crossOrigin="anonymous"` **且服务器返回 CORS 头**，否则**静默降级**（`error` 为 `null`、无频谱数据，元素走原生输出不会静音）；一旦成功创建过 Web Audio 图，之后切到不支持 CORS 的跨域源时，`useMedia` / `useAudioPlayer` 会**自动重建媒体元素降级**（新元素不建图、走原生输出不静音，频谱随之失效）；直接自行操作原生媒体元素的场景则需业务保证所有音频源统一同源或满足 CORS。
- **同一元素只能建一次 source**：同一 `mediaEl` 被多个 `useAudioGraph` 实例共用时，source 复用缓存、各自建 analyser，声音不会受影响；但**不要**在别处再对同一元素调 `createMediaElementSource`。
- **传入 `onFrame` 后 `frame` 状态不再更新**：两条路径互斥，按渲染方式二选一。
- **暂停语义**：默认 `pauseWhenPaused: true`，暂停即停帧——无 `onFrame` 时 `frame` 会回到 `EMPTY_FRAME`（UI 记得做空态），有 `onFrame` 时画面定格（需自行清屏 / 淡出时可在 `onFrame` 内处理）。
- **`resume` 需要用户手势**：无手势环境（如自动播放被拦截）可能一直 `suspended`，音频仍在播但分析数据全为 0。
- **`fftSize` 必须为 2 的幂**：传非法值会被归一化为 256（[normalizeFft](webAudio.ts)）；频率 bin 数量 = `fftSize / 2`，越大频率分辨率越高、时域响应越慢。
- **帧率控制**：默认不限制（`minInterval = 0`，即跟屏幕刷新率）；移动端或性能敏感场景建议设置 `minInterval`。
- **与淡入淡出的共存**：`useMedia` / `useAudio` 开启 `enableFade` 时共用同一共享图（gain 链路），频谱分析不受影响；若媒体元素跨域未配置 CORS，两者都会静默降级（无频谱、无淡入淡出，元素走原生输出，声音正常）。
- **与 `AudioVisualizer` 的关系**：`AudioVisualizer` 内部固定 `fftSize: 256`、`smoothing: 0.82`、`minDecibels: -85`、`maxDecibels: -25`、`enableWaveform: false`，并使用 `onFrame` 直绘 Canvas；需要完全自定义参数或绘制时直接使用本 Hook。
