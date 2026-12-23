---
title: Yrc 歌词组件
order: 2
nav:
  title: 组件
  order: 1
group:
  title: 歌词
  order: 2
mobile: false
---

# Yrc 歌词组件

## 何时使用

`Yrc` 是 **YRC 逐字歌词组件**：解析 YRC 格式歌词原文，按播放进度定位当前行，并在当前行内计算**逐字扫光进度**（`--progress` CSS 变量驱动字的渐变填充），配合 BetterScroll 实现歌词自动滚动。

- **逐字高亮**：lyric-kit `parseYRC` 解析逐字时间轴、`findLyricIndex` 定位当前行、`getWordSweepProgress` 计算每个字的扫过进度（钳制 0~1）
- **扫光进度**：每个字写入 `--progress` CSS 变量，由样式层消费实现「已唱部分变色、未唱部分灰色」的渐变填充效果
- **自动滚动**：当前行变化时以 300ms 动画滚动到可视区，`offsetY` 控制目标行在视口中的位置
- **手动滚动打断**：用户拖动 / 滚轮滚动时暂停自动跟随，停止操作 2s 后恢复并滚回当前行
- **渲染性能**：每行拆成独立 `memo` 组件，非当前行固定传 `currentTime = 0` 保证 memo 命中——高频时间更新只有当前行重渲染
- **时间来源**：`currentTimeMs` prop 由外部传入（通常订阅 [`usePlaybackTimeStore`](../../store/README.md) 的高精度时间），组件本身不依赖 store，与播放器组件解耦
- **定位**：纯展示组件，歌词原文与播放进度均由外部提供

适合需要完整歌词列表滚动 + 单行内逐字变色进度（KTV / 逐字动画）的场景。如果只需要整行高亮，请使用 [Lrc](../Lrc/README.md)；如果需要「当前行 + 下一行」舞台式双行布局，请使用 [KaraokeLyric](../KaraokeLyric/README.md)。

## 代码演示

### 基础用法

传入 YRC 歌词原文与高精度播放时间（毫秒）。下面的示例用 `setInterval` 模拟 `currentTimeMs` 前进，展示当前行高亮与逐字扫光；实际项目中通常由父组件订阅 `usePlaybackTimeStore` 后传入。

<code src="./demo/basic.tsx"></code>

> 提示：真实歌词往往带开头的网易云 JSON 元数据行，lyric-kit 解析时会自动跳过；示例为便于阅读只保留了 YRC 歌词行。

### 自定义滚动行为

`scrollStartLine` 控制「从第几行开始触发自动滚动」，`offsetY` 控制「当前行停留在视口的什么位置」。示例中前 2 行（片头信息）不触发滚动，当前行停留在视口偏上 60px 处。

<code src="./demo/custom-scroll.tsx"></code>

- `offsetY={true}`（默认）：滚到目标行居中位置
- `offsetY={数字}`：相对目标行的纵轴像素偏移，**负值向上偏移**，实现「当前行偏上 N 行」

### 配合 AudioPlayer 使用

实际项目中将 `usePlaybackTimeStore(selectPlaybackTimeMs)` 的高精度时间传给 `currentTimeMs`，切歌时 `useAudioPlayer` 会自动重置时间 store，歌词同步归零：

<code src="./demo/with-player.tsx"></code>

## API

| 参数              | 说明                                                                                                           | 类型                  | 默认值 |
| ----------------- | -------------------------------------------------------------------------------------------------------------- | --------------------- | ------ |
| `lyric`           | YRC 歌词原文；变化时重置高亮与滚动状态（切歌场景直接换值即可）                                                 | `string \| undefined` | `""`   |
| `currentTimeMs`   | 高精度播放时间（毫秒），用于定位当前行与逐字进度；通常订阅 `usePlaybackTimeStore(selectPlaybackTimeMs)` 后传入 | `number`              | `0`    |
| `className`       | 追加到滚动容器的类名                                                                                           | `string`              | `""`   |
| `scrollStartLine` | 从第几行（0-based）开始触发自动滚动。**只控制触发时机**，不控制目标行在屏幕上的偏移位置（偏移交给 `offsetY`）  | `number`              | `0`    |
| `offsetY`         | 传给 `scrollToElement` 的 offsetY：`true` 居中；数字为相对目标元素的像素偏移（负值向上）                       | `boolean \| number`   | `true` |

### 类型定义

```ts
export interface YrcProps {
  /** 歌词原文（YRC 格式） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /** 从第几行（0-based）开始触发自动滚动，默认 0 */
  scrollStartLine?: number;
  /** 传给 scrollToElement 的 offsetY：true 居中，数字为像素偏移 */
  offsetY?: boolean | number;
}
```

## 说明

### 时间 prop 与行定位

组件接收 `currentTimeMs`（毫秒）prop，通过 `findLyricIndex(list, currentTime)` 定位当前行；行号变化时更新高亮并触发自动滚动，未到第一行时返回 -1、不高亮任何行。时间由外部驱动（本仓库页面订阅 `usePlaybackTimeStore` 后传入），组件自身不订阅任何 store。

### 逐字扫光进度（`--progress` 驱动）

- 当前行内每个字通过 `getWordSweepProgress(w, item.startTime, currentTime)` 计算扫过进度，`clamp` 钳制到 0~1
- 进度以 `--progress` CSS 变量写到 `.line-word` 元素上，渐变填充完全由样式层消费——**高频时间更新不触发 React 重渲染之外的任何 DOM 测量**
- **非当前行固定传 0**：`--progress` 恒为 0（不计算扫光进度），当前行才传真实 `currentTime`——高频时间更新时其余行全部命中 memo，杜绝整屏重渲染

### 自动滚动与手动打断

与 [Lrc](../Lrc/README.md) 同一套滚动机制：

- **BScroll 生命周期**：首次有歌词时 rAF 等待 DOM 提交后创建实例（`probeType: 3`、`click: true`、`mouseWheel: true`）；切歌（`lyric` 变化）时只调 `refresh()` 不销毁重建，滚动位置显式归零；卸载时 destroy 并清理全部计时器
- **自动滚动**：行号变化且当前行 `>= scrollStartLine` 时，调用 `scrollToElement(el, 300, 0, offsetY)` 以 300ms 动画滚动到目标行；`scrollStartLine` 只控制「触发时机」，偏移位置完全由 `offsetY` 决定
- **用户滚动 vs 程序滚动**：`programScrolling` 标记区分滚动来源——自动滚动触发的 `scroll` 事件被忽略，用户滚动才进入暂停流程
- **恢复自动跟随**：用户滚动时清除恢复计时器；停止操作 **2s**（`RESUME_DELAY`）后恢复自动滚动并滚回当前行
- **兜底清除标记**：目标位置与当前位置相同时 BScroll 不触发 `scrollEnd`，用 `PROGRAM_SCROLL_TIMEOUT`（350ms）兜底清除 `programScrolling`

### 渲染性能

`LyricLine` 为独立 `memo` 组件：**非当前行传 `currentTime = 0`、当前行才传真实时间**——播放进度高频更新时只有当前行 props 变化，其余行全部命中 memo，杜绝整屏重渲染。

### 使用场景

1. **播放器歌词页**：配合 `AudioPlayer` / `useAudioPlayer`，从 `react-music-kit/hooks` 的 `usePlaybackTimeStore(selectPlaybackTimeMs)` 订阅毫秒时间后传入；同一首歌可同时提供 LRC / YRC 两种歌词
2. **逐字 KTV 场景**：需要字级精度进度（如逐字变色、逐字动画）时使用本组件；单行双行舞台式布局见 [KaraokeLyric](../KaraokeLyric/README.md)
3. **独立歌词容器**：任何能提供毫秒级播放时间的播放器（`useAudioPlayer` / `AudioPlayer` + `usePlaybackTimeStore`）都能驱动

### 注意事项

- **时间由外部传入**：组件只接收 `currentTimeMs` prop，不订阅任何 store。本仓库由页面订阅 [`usePlaybackTimeStore`](../../store/README.md)（`useAudioPlayer` 的 rAF 同步写入）后传入；独立使用时自行提供毫秒时间或调用 `setCurrentTimeByMs` / `setCurrentTimeBySeconds` 写入时间 store 后订阅
- **切歌时时间会自动归零**：[`useAudioPlayer`](../../hooks/useAudioPlayer/README.md) 在 `currentSong?.id` 变化时强制 `reset()` 时间 store——配合 `lyric` 变化的重置逻辑，新歌开头不会闪现旧歌的歌词位置
- **逐字进度依赖逐字时间轴**：YRC 原文必须带每字的时间信息，否则 `getWordSweepProgress` 退化为整行进度（视觉上仍可用，但无逐字效果）
- **容器必须有确定高度**：滚动由组件内部滚动容器实现，父级需要固定高度（配合 `overflow: hidden`）
- **切歌重置**：`lyric` 变化即重置滚动与高亮；若列表清空需保留上一次歌词，外部「传入同一段原文」即可
- **解析容错**：`parseYRC` 抛错时降级为空列表（仅 `console.error`），组件渲染空容器、不会崩溃
- **SSR 安全**：BScroll 创建与 `window.setTimeout` 均在 `useEffect` 中执行，服务端渲染时仅输出静态 DOM
