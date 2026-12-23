---
title: Lrc 歌词组件
order: 1
nav:
  title: 组件
  order: 1
group:
  title: 歌词
  order: 2
mobile: false
---

# Lrc 歌词组件

## 何时使用

`Lrc` 是 **LRC 逐行歌词组件**：解析 LRC 格式歌词原文，按播放进度定位并高亮当前行，配合 BetterScroll 实现歌词自动滚动。

- **逐行高亮**：lyric-kit `parseLRC` 解析原文、`findLyricIndex` 按毫秒级播放时间定位当前行
- **自动滚动**：当前行变化时以 300ms 动画滚动到可视区，`offsetY` 控制目标行在视口中的位置（居中或像素偏移）
- **手动滚动打断**：用户拖动 / 滚轮滚动时暂停自动跟随，停止操作 2s 后恢复并滚回当前行
- **渲染性能**：每一行拆成独立 `memo` 组件，播放进度高频更新时只有高亮状态变化的两行重渲染
- **时间来源**：`currentTimeMs` prop 由外部传入（通常订阅 [`usePlaybackTimeStore`](../../store/README.md) 的高精度时间），组件本身不依赖 store，与播放器组件解耦
- **定位**：纯展示组件——不请求歌词、不操作音频，歌词原文与播放进度均由外部提供

适合需要按行高亮、自动滚动跟随播放进度展示 LRC 歌词的播放器歌词页或独立歌词容器。如果需要逐字扫光效果，请使用 [Yrc](../Yrc/README.md)。

## 代码演示

### 基础用法

传入 LRC 歌词原文与高精度播放时间（毫秒）。下面的示例用 `setInterval` 模拟 `currentTimeMs` 前进；实际项目中通常由父组件订阅 `usePlaybackTimeStore` 后传入。

<code src="./demo/basic.tsx"></code>

### 自定义滚动行为

`scrollStartLine` 控制「从第几行开始触发自动滚动」，`offsetY` 控制「当前行停留在视口的什么位置」。示例中前 2 行（片头信息）不触发滚动，当前行停留在视口偏上 60px 处。

<code src="./demo/custom-scroll.tsx"></code>

- `offsetY={true}`（默认）：滚到目标行居中位置
- `offsetY={数字}`：相对目标行的纵轴像素偏移，**负值向上偏移**，实现「当前行偏上 N 行」

### 配合 AudioPlayer 使用

实际项目中将 `usePlaybackTimeStore(selectPlaybackTimeMs)` 的高精度时间传给 `currentTimeMs`，切歌时 `useAudioPlayer` 会自动重置时间 store，歌词同步归零：

<code src="./demo/with-player.tsx"></code>

## API

| 参数              | 说明                                                                                                          | 类型                  | 默认值 |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | --------------------- | ------ |
| `lyric`           | LRC 歌词原文；变化时重置高亮与滚动状态（切歌场景直接换值即可）                                                | `string \| undefined` | `""`   |
| `currentTimeMs`   | 高精度播放时间（毫秒），用于定位当前行；通常订阅 `usePlaybackTimeStore(selectPlaybackTimeMs)` 后传入          | `number`              | `0`    |
| `className`       | 追加到滚动容器的类名                                                                                          | `string`              | `""`   |
| `scrollStartLine` | 从第几行（0-based）开始触发自动滚动。**只控制触发时机**，不控制目标行在屏幕上的偏移位置（偏移交给 `offsetY`） | `number`              | `0`    |
| `offsetY`         | 传给 `scrollToElement` 的 offsetY：`true` 居中；数字为相对目标元素的像素偏移（负值向上）                      | `boolean \| number`   | `true` |

### 类型定义

```ts
export interface LrcProps {
  /** 歌词原文（LRC 格式） */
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

### 自动滚动与手动打断

- **BScroll 生命周期**：
  - **首次有歌词**：rAF 等待 React 完成 DOM 提交后创建 `BScroll` 实例（`probeType: 3`、`click: true`、`mouseWheel: true`），并一次性绑定 `beforeScrollStart` / `mousewheelStart` / `scroll` / `scrollEnd` 事件
  - **切歌（lyric 变化）**：实例**不销毁重建**，只调 `refresh()` 重算滚动尺寸；滚动位置显式归零，避免旧歌偏移带到新歌
  - **卸载**：destroy 实例并清理全部计时器（`disposed` 标记防止 destroy 过程中事件回调再启 timer）
- **自动滚动**：行号变化且当前行 `>= scrollStartLine` 时，调用 `scrollToElement(el, 300, 0, offsetY)`，以 300ms 动画滚动到目标行；`scrollStartLine` 只控制「从第几行开始触发」，目标行在屏幕上的偏移位置完全由 `offsetY` 决定
- **用户滚动 vs 程序滚动**：`programScrolling` 标记区分滚动来源——自动滚动触发的 `scroll` 事件被忽略，用户滚动才进入「暂停自动跟随」流程
- **恢复自动跟随**：用户滚动时清除恢复计时器（防止 timer 在滚动过程中到期打断用户）；停止操作 **2s**（`RESUME_DELAY`）后恢复自动滚动并滚回当前行
- **兜底清除标记**：目标位置与当前位置相同时 BScroll 不触发 `scrollEnd`，用 `PROGRAM_SCROLL_TIMEOUT`（350ms）兜底清除 `programScrolling`，避免后续用户滚动被误判为程序滚动

### 渲染性能

`LyricLine` 为独立 `memo` 组件，props 只有 `item` 与 `active`：`currentTimeMs` 高频变化时行组件不随父组件重渲染，仅「高亮行切换」影响相邻两行。

### 使用场景

1. **播放器歌词页**：配合 `AudioPlayer` / `useAudioPlayer`，从 `react-music-kit/hooks` 的 `usePlaybackTimeStore(selectPlaybackTimeMs)` 订阅毫秒时间后传入；窗口内切换 `currentPlayingSongId` 时按需拉取歌词并更新 `lyric`
2. **独立歌词容器**：任何能提供毫秒级播放时间的播放器（`useAudioPlayer` / `AudioPlayer` + `usePlaybackTimeStore`）都能驱动
3. **歌词定位展示**：配合 `offsetY` 实现「当前行偏上」的歌词布局

### 注意事项

- **时间由外部传入**：组件只接收 `currentTimeMs` prop，不订阅任何 store。本仓库由页面订阅 [`usePlaybackTimeStore`](../../store/README.md)（`useAudioPlayer` 的 rAF 同步写入）后传入；独立使用时自行提供毫秒时间或调用 `setCurrentTimeByMs` / `setCurrentTimeBySeconds` 写入时间 store 后订阅
- **切歌时时间会自动归零**：[`useAudioPlayer`](../../hooks/useAudioPlayer/README.md) 在 `currentSong?.id` 变化时强制 `reset()` 时间 store——配合 `lyric` 变化的重置逻辑，新歌开头不会闪现旧歌的歌词位置
- **容器必须有确定高度**：滚动由组件内部滚动容器实现，父级需要固定高度（配合 `overflow: hidden`），否则所有歌词直接平铺、滚动不会发生
- **切歌重置**：`lyric` 变化即重置滚动与高亮；若列表清空需保留上一次歌词，外部「传入同一段原文」即可
- **解析容错**：`parseLRC` 抛错时降级为空列表（仅 `console.error`），组件渲染空容器、不会崩溃
- **SSR 安全**：BScroll 创建与 `window.setTimeout` 均在 `useEffect` 中执行，服务端渲染时仅输出静态 DOM
