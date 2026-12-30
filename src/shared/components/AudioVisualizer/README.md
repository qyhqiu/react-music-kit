---
title: AudioVisualizer 频谱可视化
order: 1
nav:
  title: 组件
  order: 1
group:
  title: 可视化
  order: 3
mobile: false
---

# AudioVisualizer 频谱可视化

## 何时使用

`AudioVisualizer` 是**频谱可视化组件**：基于 [`useAudioGraph`](../../hooks/useAudioGraph/README.md) 采集频谱数据，通过 `onFrame` 回调**零渲染**直绘 Canvas，内置 **7 种波形模式**。

- **7 种模式**：渐变柱状、对称音浪柱、垂直细线、闪电脉冲、双轨曲线、双轨柱状、平滑填充波形，一个 `mode` prop 切换
- **自定义主题**：`theme={{ primary, accent }}` 一键换色，各模式的渐变/辉光均由这两个颜色派生，运行时切换即时生效
- **降帧省电**：`fps` 限制最大帧率（如 30/15/5），后台或省电场景降低功耗，运行时切换即时生效
- **暂停隐藏**：`hiddenWhenPaused` 暂停时隐藏画布（不销毁、恢复自动显现），可与 `pauseWhenPaused` 定格组合
- **零 React 重渲染**：数据经 `useAudioGraph` 的 `onFrame` 直抛给 Canvas，rAF 级流畅度不触发组件重渲染
- **自适应画布**：ResizeObserver + window resize 双监听，DPR 感知缩放，rAF 节流合并，防止强制回流
- **暂停自动定格**：内部 `pauseWhenPaused` 生效，音频暂停时自然停帧，无需外部传 `playing` 状态
- **错误可外传**：建图过程真实异常（环境不支持 Web Audio 等）时通过 `onError` 通知外部（如 Toast 提示）；跨域未配 CORS 时静默降级为无频谱（不触发 `onError`）
- **定位**：纯展示层，数据全部来自底层 Hook；与 [`useAudioPlayer`](../../hooks/useAudioPlayer/README.md) / [`AudioPlayer`](../../pc/components/AudioPlayer/README.md) store 中的 `audioEl`、以及 [`useAudio`](../../hooks/useAudio/README.md) 返回的 `audioEl` 天然衔接

适合播放器封面频谱、播放页背景律动、设置项多形态频谱切换，或任意 `HTMLMediaElement`（audio / video）驱动的可视化场景。

## 代码演示

### 基础用法

用 `useAudio` 创建音频并拿到 `audioEl`，传给 `mediaEl`；父容器需要有确定宽高，画布默认撑满 `100% × 100%`。注意 `crossOrigin: "anonymous"` 是频谱分析的前提。

<code src="./demo/basic.tsx"></code>

### 七种模式切换

`mode`、`bars`、`wavePoints` 运行时切换即时生效——参数走 `paramsRef`，**不会重建 AudioNode**。点击按钮即可在 7 种频谱形态间切换。

<code src="./demo/modes.tsx"></code>

### 自定义主题 / 降帧省电 / 暂停隐藏

`theme` 换色、`fps` 限帧、`hiddenWhenPaused` 暂停隐藏——三者均运行时即时生效：

<code src="./demo/theme.tsx"></code>

### 错误处理

当环境不支持 Web Audio 等真实初始化异常发生时，`onError` 会收到失败原因、组件不渲染画布；**跨域未配 CORS 时静默降级**（画布正常渲染但无频谱数据，元素走原生输出不静音）。

<code src="./demo/error-handling.tsx"></code>

## API

| 参数              | 说明                                                                                                                                      | 类型                                                                                           | 默认值   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------- |
| `mediaEl`         | 任意媒体元素（audio 或 video），作为 Web Audio 源                                                                                         | `HTMLMediaElement \| null`                                                                     | **必填** |
| `mode`            | 频谱可视化模式（见下表）                                                                                                                  | `"bars" \| "barWave" \| "vertLines" \| "lightning" \| "doubleLine" \| "doubleBars" \| "waves"` | `"bars"` |
| `bars`            | 柱形模式（`bars`）的采样点 / 柱子数量                                                                                                     | `number`                                                                                       | `48`     |
| `wavePoints`      | 波形模式（除 `bars` 外 6 种）的采样点数量                                                                                                 | `number`                                                                                       | `100`    |
| `pauseWhenPaused` | 音频暂停时是否停止采样并定格画面（`false` 时暂停仍保持采样，用于持续绘制或淡出）                                                          | `boolean`                                                                                      | `true`   |
| `theme`           | 自定义主题色：`primary`（主色）/ `accent`（强调色），各模式渐变/辉光由其派生；缺省默认霓虹配色                                          | `{ primary?: string; accent?: string }`                                                       | -        |
| `fps`             | 最大帧率（降帧省电），如 `30` 表示最高 30fps；`0` = 不限帧（rAF 全速）                                                                   | `number`                                                                                       | `0`      |
| `hiddenWhenPaused`| 暂停时隐藏画布（`visibility: hidden`，不销毁画布、恢复播放自动显现）；与 `pauseWhenPaused` 定格可组合使用                                 | `boolean`                                                                                      | `false`  |
| `onError`         | 初始化真实异常（环境不支持 Web Audio 等）时的回调，用于外部 UI 提示（如 Toast）；触发时组件不渲染画布（跨域未配 CORS 属静默降级，不触发） | `(reason: string) => void`                                                                     | -        |
| `style`           | 追加到画布的样式（与默认 `width/height: 100%; display: block` 合并）                                                                      | `CSSProperties`                                                                                | -        |
| `className`       | 画布类名                                                                                                                                  | `string`                                                                                       | -        |

### 类型定义

```ts
export type AudioVisualizerMode =
  | 'bars'
  | 'barWave'
  | 'vertLines'
  | 'lightning'
  | 'doubleLine'
  | 'doubleBars'
  | 'waves';

export interface AudioVisualizerProps {
  /** 任意媒体元素（audio 或 video），均可作为 Web Audio 源 */
  mediaEl: HTMLMediaElement | null;
  /** 频谱可视化模式，默认 'bars' */
  mode?: AudioVisualizerMode;
  /** 柱形波形模式下的采样点数量，默认 48 */
  bars?: number;
  /** 波形模式下的采样点数量，默认 100 */
  wavePoints?: number;
  /** 自定义主题色（各模式渐变/辉光由其派生），默认霓虹配色 */
  theme?: { primary?: string; accent?: string };
  /** 最大帧率（降帧省电），默认 0 = 不限帧 */
  fps?: number;
  /** 暂停时隐藏画布，默认 false */
  hiddenWhenPaused?: boolean;
  /** 音频暂停时是否停帧定格，默认 true */
  pauseWhenPaused?: boolean;
  /** 音频解析或初始化失败时的回调 */
  onError?: (reason: string) => void;
  style?: CSSProperties;
  className?: string;
}
```

### mode 模式说明

| mode         | 视觉形态                      | 说明                                                  |
| ------------ | ----------------------------- | ----------------------------------------------------- |
| `bars`       | 底部对齐渐变柱 + 白色高亮顶边 | 基础柱状图；每根柱子独立青→紫渐变，亮度随频率位置偏移 |
| `barWave`    | 居中上下对称的圆头音浪柱      | 横向三段渐变（青→蓝→紫），柱高不足时退化为圆点        |
| `vertLines`  | 居中上下对称的垂直细线        | 2px 细线，横向青→蓝→靛渐变                            |
| `lightning`  | 上下贴合、尖角连接的闪电脉冲  | 上下各一条折线组成闭合脉冲，青→紫渐变描边 + 辉光      |
| `doubleLine` | 上下两条独立的平滑贝塞尔曲线  | 上蓝下青，各自辉光描边                                |
| `doubleBars` | 上下两排对称的圆角柱子        | 上排蓝、下排紫；下排数据错位半个周期，视觉错落        |
| `waves`      | 上下曲线闭合的平滑填充波形    | 渐变填充区域 + 双色辉光描边，最接近传统音浪           |

> `mode`、`bars`、`wavePoints` 运行时切换即时生效——参数走 `paramsRef`，**不会重建 AudioNode**。

## 说明

### 目录结构

| 文件                                           | 职责                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| [index.tsx](index.tsx)                         | 组件主体：接 `useAudioGraph`、错误外传、绘制路由、画布尺寸自适应 |
| [drawBars.ts](drawBars.ts)                     | 模式 `bars`：分箱均值柱状 + 渐变缓存 + 白色顶边                  |
| [drawRoundedBarWave.ts](drawRoundedBarWave.ts) | 模式 `barWave`：圆头对称音浪柱                                   |
| [drawVertLines.ts](drawVertLines.ts)           | 模式 `vertLines`：垂直对称细线                                   |
| [drawLightning.ts](drawLightning.ts)           | 模式 `lightning`：闪电脉冲闭合折线                               |
| [drawDoubleLine.ts](drawDoubleLine.ts)         | 模式 `doubleLine`：双轨贝塞尔曲线                                |
| [drawDoubleBars.ts](drawDoubleBars.ts)         | 模式 `doubleBars`：双排圆角柱                                    |
| [drawWaves.ts](drawWaves.ts)                   | 模式 `waves`：双轨闭合填充波形                                   |
| [helper.ts](helper.ts)                         | 数据平滑采样、渐变缓存                                           |

### 渲染管线

```
useAudioGraph(mediaEl, {
  fftSize: 256, smoothing: 0.82,
  minDecibels: -85, maxDecibels: -25,   ← 固定灵敏度，匹配视觉表现
  enableWaveform: false,                ← 只用频域数据
  pauseWhenPaused: true,                ← 暂停自动停帧，画面定格
  onFrame: (f) => draw(f.frequency),    ← 零 React 渲染直绘
})
      │
      ▼
draw(frequency)：
  1. 读 sizeRef 缓存的 CSS 尺寸（拒绝 clientWidth 强制回流与精度丢失）
  2. clearRect 清屏（数据为空时先清屏再返回，避免残留上一帧）
  3. 按 paramsRef 中的 mode 路由到对应绘制函数
```

### 性能设计

| 手段                 | 位置                   | 效果                                             |
| -------------------- | ---------------------- | ------------------------------------------------ |
| `onFrame` 直绘       | 接 `useAudioGraph`     | rAF 帧率下 **0 次 React 重渲染**                 |
| `paramsRef` 缓存参数 | `mode/bars/wavePoints` | 参数变化不导致底层 Hook 回调重建                 |
| `sizeRef` 缓存尺寸   | draw 内                | 绘制循环里零 DOM 测量（避免强制回流）            |
| rAF 节流 + 尺寸比较  | resize 处理            | 同一帧内多次触发合并；尺寸/DPR 未变直接跳过      |
| 渐变缓存             | `ensureGradients`      | 渐变对象按 `h × n` 缓存复用（resize 时失效重建） |
| 内存复用             | `useAudioGraph` 内部   | 频谱 buffer / frame 对象跨帧复用，避免高频 GC    |

### 画布尺寸自适应

- 挂载时立即测量一次 + `ResizeObserver`（观察 `parentElement ?? canvas`）+ `window.resize` 双监听；
- 用 `getBoundingClientRect()` 取 **CSS 尺寸**（整数化），`canvas.width/height = CSS 尺寸 × devicePixelRatio`，再 `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` 缩放——高分屏清晰，逻辑坐标始终是 CSS 像素；
- 尺寸或 DPR 真正变化才重建，并失效渐变缓存。

### 数据平滑

- `getSmoothedValues`：只取前 **70% 有效频段**（高频段对视觉贡献小且多为噪声）；每个采样点做 **3 点均值平滑**，再做 `pow(x, 0.8)` 非线性放大——小音量也能有可见起伏，大音量不溢出；
- `ensureGradients`：`bars` 模式按柱子数量生成青→紫渐变数组（`hsla(190 + i×1.2)` → `hsla(260 + i×1.2)`），按画布高度与柱子数缓存。

### 错误处理（`error` → `onError` + 不渲染）

`useAudioGraph` 初始化真实异常（不支持 Web Audio 等）时 `error` 非空，组件做两件事：

1. **通知外部**：`error` 变化时调用 `onError(error)`，业务层可弹 Toast 提示用户（跨域未配 CORS 属静默降级，不会走到这里）；
2. **不渲染画布**：组件 `return null`——频谱缺失不影响播放器其他 UI。

### 使用场景

1. **播放器封面频谱**：配合 `AudioPlayer` / `useAudioPlayer`，从物理 store 取 `audioEl` 传入（需 `crossOrigin="anonymous"`）：

```tsx | pure
import { useState } from 'react';
import { AudioPlayer, AudioVisualizer } from 'react-music-kit';
import { usePlayerPhysicalStore } from 'react-music-kit/hooks';
import { selectAudioEl } from 'react-music-kit/selectors';

export default function Demo() {
  const audioId = 'visualizer-demo';
  const audioEl = usePlayerPhysicalStore(selectAudioEl, audioId);
  return (
    <>
      <AudioPlayer
        audioId={audioId}
        service={fetchPlayUrl}
        crossOrigin="anonymous"
      />
      <div style={{ width: 300, height: 120 }}>
        <AudioVisualizer mediaEl={audioEl} mode="bars" />
      </div>
    </>
  );
}
```

2. **播放页背景律动**：全屏容器 + `mode="waves"` 或 `"lightning"`，作为沉浸式背景。
3. **多形态切换**：把 `mode` 绑到设置项，一个组件覆盖 7 种频谱形态（模式切换零成本）。
4. **任意媒体元素**：不限于播放器——任何 `HTMLMediaElement`（video 等）都能驱动。

### 注意事项

- **`crossOrigin` 与 CORS**：分析跨域音频必须设置 `crossOrigin="anonymous"` 且资源服务器返回 CORS 头，否则**静默降级为无频谱**（画布渲染但无数据、元素不静音）；一旦成功创建过 Web Audio 图，之后切到不支持 CORS 的跨域源时，`useMedia` / `useAudioPlayer` 会**自动重建媒体元素降级**（新元素不建图、走原生输出不静音，频谱随之失效）；直接自行操作原生媒体元素的场景则需业务保证所有音频源统一同源或满足 CORS。
- **父容器必须有尺寸**：画布默认 `width/height: 100%`，父级没有确定宽高时画布尺寸为 0，什么都不显示；组件通过 ResizeObserver 跟随父级变化。
- **暂停时画面定格**：`pauseWhenPaused` 默认 `true`，暂停即停帧定格；传 `false` 可让暂停期间继续采样绘制（如需暂停淡出等效果，也可自行包一层样式控制透明度）。
- **`bars` 只对 `bars` 模式生效**，`wavePoints` 对另外 6 种模式生效；调大点数会获得更精细的波形，同时增加每帧计算量。
- **绘制参数固化在组件内**（fftSize 256、smoothing 0.82 等），暂不支持透传；需要完全自定义时请直接用 [`useAudioGraph`](../../hooks/useAudioGraph/README.md) + 自己的绘制函数。
- **SSR 安全**：分析逻辑全部在 `useEffect` 中执行，服务端渲染时画布正常输出、无数据绘制；客户端不支持 Web Audio 时 `error` 非空，组件渲染为 `null` 并触发 `onError`。
