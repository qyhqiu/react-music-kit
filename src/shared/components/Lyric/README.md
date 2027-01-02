---
title: Lyric 歌词组件
order: 2
nav:
  title: 组件
  order: 1
group:
  title: 歌词
  order: 2
mobile: false
---

# Lyric 歌词组件

## 何时使用

`Lyric` 是**统一歌词组件**：传入任意格式歌词原文（LRC / Enhanced LRC / YRC / KRC / QRC / 纯文本），由 lyric-kit `parseLyric` 自动嗅探格式并解析，**内部自动选择渲染器**（该行有词级时间戳 → 逐字扫光；否则整行高亮）——业务不再需要先判断「这是 LRC 还是 YRC」再决定 import 哪个组件，也无需传任何模式参数。播放进度定位当前行，词级时间轴可用时在当前行内计算**逐字扫光进度**（`--progress` CSS 变量驱动字的渐变填充），配合 BetterScroll 实现歌词自动滚动。

- **格式嗅探**：lyric-kit `parseLyric` 自动嗅探 LRC / Enhanced LRC / YRC / KRC / QRC / 纯文本并解析；`findLyricIndex` 定位当前行、`getWordSweepProgress` 计算每个字的扫过进度（钳制 0~1）
- **扫光进度**：每个字写入 `--progress` CSS 变量，由样式层消费实现「已唱部分变色、未唱部分灰色」的渐变填充效果
- **自动滚动**：当前行变化时以 300ms 动画滚动到可视区，`offsetY` 控制目标行在视口中的位置（居中 / 贴顶 / 像素偏移）
- **手动滚动打断**：用户拖动 / 滚轮滚动时暂停自动跟随，停止操作 2s 后恢复并滚回当前行
- **手动定位条（`manualScroll`）**：手动滚动时在中线显示预览定位条（时间 + 播放按钮），点击播放按钮 seek 到该行
- **时间校准（`offsetMs`）**：歌词整体时间偏移校准，±100ms 步进（与 KaraokeLyric / Lrc 对齐）
- **渲染性能**：每行拆成独立 `memo` 组件，非当前行固定传 `currentTime = 0` 保证 memo 命中——高频时间更新只有当前行重渲染
- **时间来源**：`currentTimeMs` prop 由外部传入（通常订阅 [usePlaybackTimeStore](../../../store/README.md) 的高精度时间），组件本身不依赖 store，与播放器组件解耦
- **样式定制**：尺寸 / 颜色全部通过 CSS 变量暴露，`className` 或 `style` 均可覆盖（见「样式定制」）
- **定位**：纯展示组件，歌词原文与播放进度均由外部提供

适合**格式不确定 / 需要统一收拢**的歌词展示场景：只传 `lyric` 字符串，组件按解析结果自动选择渲染器（词级时间轴可用时逐字扫光，否则整行高亮）。如果需要「当前行 + 下一行」舞台式双行布局，请使用 [KaraokeLyric](../KaraokeLyric/README.md)；[Lrc](../Lrc/README.md) / [Yrc](../Yrc/README.md) 为单一模式组件。

## 代码演示

### YRC 逐字扫光

传入 YRC 歌词原文（带词级时间轴）与高精度播放时间（毫秒）。示例用 `setInterval` 模拟 `currentTimeMs` 前进，展示当前行高亮与逐字扫光；实际项目中通常由父组件订阅 `usePlaybackTimeStore` 后传入。

<code src="./demo/basic.tsx"></code>

### LRC 整行高亮

传入纯 LRC 歌词原文（无词级时间轴）——同一组件、同一传参：`parseLyric` 自动嗅探格式，无词级时间轴的行自动降级为整行高亮：

<code src="./demo/lrc.tsx"></code>

### 配合 AudioPlayer + manualScroll 手动定位

实际项目完整链路：`AudioPlayer` 播放 → 时间 store 订阅毫秒值传入 → **LRC / YRC 格式一键切换**（同一组件、同一传参）→ `manualScroll` 开启手动定位（拖动歌词暂停跟随，点击定位条播放按钮经 `onSeek` 秒口径回调直接 seek，`onSeek` 可透传 `usePlayerActions` 的同名方法）：

<code src="./demo/with-player.tsx"></code>

## API

| 参数              | 说明                                                                                                                                             | 类型                            | 默认值  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ------- |
| `lyric`           | 歌词原文（**任意格式**：LRC / Enhanced LRC / YRC / KRC / QRC / 纯文本，`parseLyric` 自动嗅探）；变化时重置高亮与滚动状态（切歌场景直接换值即可） | `string \| undefined`           | `""`    |
| `currentTimeMs`   | 高精度播放时间（毫秒），用于定位当前行与逐字进度；通常订阅 `usePlaybackTimeStore(selectPlaybackTimeMs)` 后传入                                   | `number`                        | `0`     |
| `className`       | 追加到滚动容器的类名；可通过类选择器覆盖 CSS 变量做样式定制（见「样式定制」）                                                                    | `string`                        | `""`    |
| `style`           | 行内样式，可传 CSS 变量做尺寸 / 颜色微调（如 `--lyric-height`，见「样式定制」）                                                                  | `React.CSSProperties`           | -       |
| `scrollStartLine` | 从第几行（0-based）开始触发自动滚动。**只控制触发时机**，不控制目标行在屏幕上的偏移位置（偏移交给 `offsetY`）                                    | `number`                        | `0`     |
| `offsetY`         | 对齐方式：`true`（默认）居中；`false` 贴顶；数字为相对中心的像素偏移（负值向上）；早期行受顶部钳制，到中线后才真正滚动                           | `boolean \| number`             | `true`  |
| `offsetMs`        | 歌词整体时间偏移校准（毫秒）：显示时间 = 行时间 + `offsetMs`；行定位按 `currentTimeMs - offsetMs` 查找                                           | `number`                        | `0`     |
| `manualScroll`    | 手动滚动定位条：`true` / 配置对象开启，`false` 关闭；`{ enabled, showTime, showPlayButton }` 可逐项开关                                          | `boolean \| ManualScrollConfig` | `false` |
| `onSeek`          | 点击定位条播放按钮的回调（**秒**，已含 `offsetMs` 校准），可直接对接 `usePlayerActions` 的 `onSeek`                                              | `(timeSeconds: number) => void` | -       |
| `bscrollOptions`  | BScroll 配置覆盖；注意依赖 `probeType >= 3` 做手动预览与编程滚动判定，覆盖低于 3 会被保底回 3                                                    | `BScrollOptions`                | -       |

### 类型定义

```ts
export interface LyricProps {
  /** 歌词原文（LRC / Enhanced LRC / YRC / KRC / QRC / 纯文本，parseLyric 嗅探） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /** 行内样式，可传 CSS 变量做尺寸微调 */
  style?: React.CSSProperties;
  /** 从第几行（0-based）开始解除顶部锁定、允许跟随滚动，默认 0 */
  scrollStartLine?: number;
  /** 对齐方式：true 居中（默认）/ false 贴顶 / 数字相对中心偏移（负值向上） */
  offsetY?: boolean | number;
  /** 歌词整体时间偏移校准（毫秒），±100ms 步进 */
  offsetMs?: number;
  /** 手动滚动定位条配置，默认关闭 */
  manualScroll?: boolean | ManualScrollConfig;
  /** 定位条播放按钮 seek 回调 */
  onSeek?: (timeSeconds: number) => void;
  /** BScroll 配置覆盖 */
  bscrollOptions?: BScrollOptions;
}

/** 手动滚动定位条配置 */
export interface ManualScrollConfig {
  /** 是否启用，默认 true */
  enabled?: boolean;
  /** 左侧是否显示时间，默认 true */
  showTime?: boolean;
  /** 右侧是否显示播放按钮，默认 true */
  showPlayButton?: boolean;
}
```

## 样式定制（CSS 变量）

组件尺寸与视觉参数全部通过 CSS 变量暴露（作用域为容器 `.music-kit-lyric-container`），支持两种覆盖方式：

**方式一：`className` 覆盖 CSS 变量**

```css | pure
.my-lyric {
  --lyric-height: 320px;
  --lyric-line-height: 20px;
  --lyric-active-color: #1677ff;
  --lyric-font-size: 16px;
}
```

**方式二：`style` 直接传 CSS 变量**

```tsx | pure
<Lyric
  lyric={lyric}
  currentTimeMs={currentTimeMs}
  style={
    {
      '--lyric-height': '320px',
      '--lyric-active-color': '#1677ff',
    } as React.CSSProperties
  }
/>
```

CSS 变量一览：

| 变量                         | 默认值                                | 说明                                                        |
| ---------------------------- | ------------------------------------- | ----------------------------------------------------------- |
| `--lyric-height`             | `429px`                               | 歌词容器高度（滚动可视区高度）                              |
| `--lyric-font-size`          | `var(--music-kit-font-size-lg, 16px)` | 歌词字号                                                    |
| `--lyric-width`              | `100%`                                | 歌词容器宽度                                                |
| `--lyric-line-height`        | `24px`                                | 歌词行高（`--lyric-inset` 随之推导）                        |
| `--lyric-inset`              | 自动推导                              | 前后占位高度（只读，由容器高与行高计算）                    |
| `--lyric-active-color`       | `var(--music-kit-text)`               | 已唱部分的扫光颜色（`::after` 叠层文字色）                  |
| `--lyric-text-color`         | `var(--music-kit-text-secondary)`     | 未唱部分的歌词文字颜色                                      |
| `--lyric-seek-time-color`    | `var(--music-kit-text-tertiary)`      | 定位条行时间颜色                                            |
| `--lyric-seek-divider-color` | `var(--music-kit-border)`             | 定位条分隔线颜色                                            |
| `--progress`（内部）         | 组件按进度写入                        | 每个字的扫光进度 0~1，驱动 `clip-path` 裁切；不建议手工覆盖 |

> **全局主题联动**：颜色变量默认引用全局语义层（variables.less 的 `--music-kit-text` / `--music-kit-text-secondary` / `--music-kit-text-tertiary` / `--music-kit-border` / `--music-kit-font-size-*`）——全局换肤（含内置暗色主题 `[data-theme="dark"]`，兼容 dumi 站的 `[data-prefers-color="dark"]`）只需覆盖语义层，歌词组件自动跟随；组件级颜色变量（`--lyric-active-color` / `--lyric-text-color` / `--lyric-seek-time-color` / `--lyric-seek-divider-color`）仍可单独覆盖做单组件微调。

> `manualScroll` 关闭时容器顶部无占位空档（首行贴顶、到中线后居中跟随）；开启时启用 contentInset 占位模型（首 / 末行也能滚到容器中心、初始滚动无空档），两种模式下 `--lyric-inset` 的消费行为不同。逐字扫光通过 `::after` 叠层（`data-text` 原文）+ `clip-path` 裁切实现，过渡 0.08s 线性。

## 说明

### 时间 prop 与行定位

组件接收 `currentTimeMs`（毫秒）prop，通过 `findLyricIndex(list, currentTimeMs - offsetMs)` 定位当前行；行号变化时更新高亮并触发自动滚动，未到第一行时返回 -1、不高亮任何行。`offsetMs` 同时作用于三处：显示时间（`startTime + offsetMs`）、行定位（`currentTimeMs - offsetMs`）、seek 回调（`startTime + offsetMs`）。时间由外部驱动（本仓库页面订阅 `usePlaybackTimeStore` 后传入），组件自身不订阅任何 store。

### 逐字扫光进度（`--progress` 驱动）

- 当前行内每个字通过 `getWordSweepProgress(w, item.startTime, currentTime)` 计算扫过进度，`clamp` 钳制到 0~1
- 进度以 `--progress` CSS 变量写到 `.line-word` 元素上，样式层用 `clip-path: inset(0 calc(100% - var(--progress) * 100%) 0 0)` 裁切 `::after` 叠层——**高频时间更新不触发任何 DOM 测量**
- **非当前行固定传 0**：`--progress` 恒为 0（不计算扫光进度），当前行才传真实 `currentTime`——高频时间更新时其余行全部命中 memo，杜绝整屏重渲染

### 自动滚动与手动打断

- **BScroll 生命周期**：首次有歌词时 rAF 等待 DOM 提交后创建实例（`probeType: 3`、`click: true`；PC 端默认开启 `mouseWheel`，移动端默认 `bounce` 回弹；`bscrollOptions` 可覆盖，但 `probeType < 3` 会被保底回 3）；切歌（`lyric` 变化）时只调 `refresh()` 不销毁重建，滚动位置显式归零；容器尺寸变化由 `ResizeObserver` 自动 refresh；卸载时 destroy 并清理全部计时器
- **自动滚动**：行号变化且当前行 `>= scrollStartLine` 时，按 `offsetY` 计算目标 y 并 `scrollTo(0, targetY, 300)` 以 300ms 动画滚动；`scrollStartLine` 只控制「触发时机」，偏移位置完全由 `offsetY` 决定
- **用户滚动 vs 程序滚动**：`programScrolling` 标记区分滚动来源——自动滚动触发的 `scroll` 事件被忽略，用户滚动才进入暂停流程
- **手动定位条（仅 `manualScroll` 开启）**：用户滚动时二分查找离容器中线最近的行，在中线显示定位条（时间 + 播放按钮，仅行号变化才 setState）；点击播放按钮回调 `onSeek((startTime + offsetMs) / 1000)`（**秒**）并立即滚到该行；停止操作 2s（`PREVIEW_HIDE_DELAY`）后定位条隐藏
- **恢复自动跟随**：用户滚动时清除恢复计时器；停止操作 **2s**（`RESUME_DELAY`）后恢复自动滚动并滚回当前行
- **seek 检测**：时间倒退超过 200ms 或跳变超过 1500ms 视为 seek——立即取消用户滚动状态与预览、按新行号定位（无动画）
- **兜底清除标记**：目标位置与当前位置相同时 BScroll 不触发 `scrollEnd`，用程序滚动时长 + 100ms 兜底清除 `programScrolling`

### 渲染性能

`LyricLine` 为独立 `memo` 组件：**非当前行传 `currentTime = 0`、当前行才传真实时间**——播放进度高频更新时只有当前行 props 变化，其余行全部命中 memo，杜绝整屏重渲染。

### 使用场景

1. **播放器歌词页**：配合 `AudioPlayer` / `useAudioPlayer`，从 `react-music-kit/hooks` 的 `usePlaybackTimeStore(selectPlaybackTimeMs)` 订阅毫秒时间后传入；**同一入口兼容 LRC / YRC 等任意格式**——业务只传 `lyric` 字符串，格式判断交给组件
2. **逐字 KTV 场景**：需要字级精度进度（如逐字变色、逐字动画）时使用本组件（词级时间轴可用时自动启用）；双行舞台式布局见 [KaraokeLyric](../KaraokeLyric/README.md)
3. **独立歌词容器**：任何能提供毫秒级播放时间的播放器（`useAudioPlayer` / `AudioPlayer` + `usePlaybackTimeStore`）都能驱动
4. **手动预览定位**：配合 `manualScroll` + `onSeek` 实现「滚动歌词 → 点播放按钮 → 跳转到该行」的交互

### 注意事项

- **时间由外部传入**：组件只接收 `currentTimeMs` prop，不订阅任何 store。本仓库由页面订阅 [usePlaybackTimeStore](../../../store/README.md)（`useAudioPlayer` 的 rAF 同步写入）后传入；独立使用时自行提供毫秒时间或调用 `setCurrentTimeByMs` / `setCurrentTimeBySeconds` 写入时间 store 后订阅
- **切歌时时间会自动归零**：[useAudioPlayer](../../../hooks/useAudioPlayer/README.md) 切歌瞬间自动把高精度时间归零——配合 `lyric` 变化的重置逻辑，新歌开头不会闪现旧歌的歌词位置
- **逐字进度依赖词级时间轴**：YRC / Enhanced LRC 带每字时间信息时逐字扫光；纯 LRC 等无词级时间轴时**自动降级整行高亮**（内部按行判定，无需业务干预）——视觉上仍可用，只是无逐字效果
- **容器必须有确定高度**：滚动由组件内部滚动容器实现，父级需要固定高度（配合 `overflow: hidden`）
- **`bscrollOptions` 覆盖注意**：手动定位与编程滚动判定依赖 `probeType >= 3` 的实时 scroll 事件，覆盖低于 3 会被保底回 3
- **切歌重置**：`lyric` 变化即重置滚动与高亮；若列表清空需保留上一次歌词，外部「传入同一段原文」即可
- **解析容错**：`parseLyric` 抛错时降级为空列表（仅 `console.error`），组件渲染空容器、不会崩溃；网易云歌词开头的 JSON 元数据行由 lyric-kit 自动跳过
- **SSR 安全**：BScroll 创建与 `window.setTimeout` 均在 `useEffect` 中执行，服务端渲染时仅输出静态 DOM
