---
title: KaraokeLyric 卡拉OK歌词
order: 3
nav:
  title: 组件
  order: 1
group:
  title: 歌词
  order: 2
mobile: false
---

# KaraokeLyric 卡拉 OK 歌词

## 何时使用

`KaraokeLyric` 是 **KTV 逐字歌词组件**：解析歌词原文（**LRC / Enhanced LRC / YRC / KRC / QRC 均可**，lyric-kit `parseLyric` 自动嗅探格式），以「当前行 + 下一行」双槽位布局展示，当前行内按字级物理进度驱动**逐字渐变填充与火花跟唱光标**，营造 KTV 舞台式跟唱体验。

- **双行舞台布局**：第一槽位放当前行（逐字进度 + 火花），第二槽位放下一行（静态占位），行切换由播放进度自动驱动
- **逐字物理进度**：每个字按自身时长占整行的物理宽度比例（flex-grow 权重），进度条、文字填充、火花位置、星星平移全部基于同一进度值，**绝无延迟**
- **火花跟唱光标**：当前字进度 0~1 之间时，火花（`ProgressSpark`，含星星点缀与动画）通过 `--progress` 精准定位在进度条尾部
- **零外部滚动依赖**：固定双行展示，不需要 BetterScroll；切歌即切换槽位内容
- **时间校准（`offsetMs`）**：歌词整体时间偏移校准，±100ms 步进（与 Lrc / Yrc / Lyric 对齐）
- **时间来源**：`currentTimeMs` prop 由外部传入（通常订阅 [usePlaybackTimeStore](../../../store/README.md) 的高精度时间），组件本身不依赖 store，与播放器组件解耦

适合全屏 / 竖屏的沉浸式 KTV 跟唱歌词页。如果需要完整歌词列表滚动，请使用 [Yrc](../Yrc/README.md) 或 [Lrc](../Lrc/README.md)。

## 代码演示

### 基础用法

传入歌词原文（任意格式，`parseLyric` 自动嗅探）与高精度播放时间（毫秒）。下面的示例用 `setInterval` 模拟 `currentTimeMs` 前进，展示当前行逐字高亮、下一行占位与行切换；实际项目中通常由父组件订阅 `usePlaybackTimeStore` 后传入。

<code src="./demo/basic.tsx"></code>

### 纯 LRC 歌词（格式嗅探降级）

`parseLyric` 自动嗅探格式：纯 LRC（无词级时间轴）同样可以直接传入——每行退化为**整行单字**展示（行进度 + 均分权重，无逐字扫光与火花定位），换 YRC / Enhanced LRC 即可获得完整逐字效果：

<code src="./demo/lrc.tsx"></code>

### 手动控制进度

组件完全受 `currentTimeMs` 驱动：暂停时间推进或拖动进度条改变 `currentTimeMs`，歌词会立即跟随定位与更新逐字进度。

<code src="./demo/manual.tsx"></code>

### 配合 AudioPlayer 使用

实际项目中将 `usePlaybackTimeStore(selectPlaybackTimeMs)` 的高精度时间传给 `currentTimeMs`，切歌时 `useAudioPlayer` 会自动重置时间 store：

<code src="./demo/with-player.tsx"></code>

## API

| 参数            | 说明                                                                                                                                | 类型                  | 默认值 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------ |
| `lyric`         | 歌词原文（**任意格式**：LRC / Enhanced LRC / YRC / KRC / QRC，`parseLyric` 自动嗅探）；变化时重置槽位与进度（切歌场景直接换值即可） | `string \| undefined` | `""`   |
| `currentTimeMs` | 高精度播放时间（毫秒），用于定位当前行与逐字进度；通常订阅 `usePlaybackTimeStore(selectPlaybackTimeMs)` 后传入                      | `number`              | `0`    |
| `className`     | 追加到容器 `.music-kit-karaoke-lyric-container` 上的类名                                                                            | `string`              | `""`   |
| `style`         | 行内样式，可传 CSS 变量做尺寸微调（如 `--karaoke-current-font-size`，见「样式定制」）                                               | `React.CSSProperties` | -      |
| `offsetMs`      | 歌词整体时间偏移校准（毫秒）：行定位与逐字进度均按 `currentTimeMs - offsetMs` 计算                                                  | `number`              | `0`    |

### 类型定义

```ts
export interface KaraokeLyricProps {
  /** 歌词原文（LRC / Enhanced LRC / YRC / KRC / QRC 均可） */
  lyric: string | undefined;
  /** 高精度播放时间（毫秒） */
  currentTimeMs: number;
  /** 额外类名 */
  className?: string;
  /** 行内样式，可传 CSS 变量做尺寸微调 */
  style?: React.CSSProperties;
  /** 歌词整体时间偏移校准（毫秒） */
  offsetMs?: number;
}
```

## 说明

### 双槽位布局与行切换

`currentIndex` 由 `findLyricIndex(list, currentTimeMs)` 按毫秒级时间定位（时间来自外部 prop），并用 `Math.max(0, idx)` 兜底（所以尚未到达第一行时也展示第一行）：第一槽位渲染 `CurrentLine`（当前行），第二槽位渲染 `NextLine`（下一行）；行号变化时两个槽位内容随之切换，无滚动动画、无 BetterScroll 依赖。

### 时间校准（`offsetMs`）

`offsetMs` 用于歌词整体时间偏移校准（±100ms 步进，与 Lrc / Yrc / Lyric 口径一致）：行定位（`findLyricIndex(list, currentTimeMs - offsetMs)`）与当前行逐字进度（`CurrentLine` 的 `currentTime`）均使用 `currentTimeMs - offsetMs` 校准后的时间——歌词整体提前 / 滞后时按需微调，切歌换歌词时重置为 0。

### 字级物理权重（`--grow-ratio`）

每个字在整行中的**物理宽度占比** = 该字时长 / 整行时长，以 `--grow-ratio` CSS 变量写入 `flex-grow`——字唱得越久占位越宽，进度条、文字、火花的横向推进与真实演唱节奏严格同步（时长数据缺失时退化为均分权重）。

### 行进度与火花定位（`--progress`）

- 行进度按「已唱完的字累计权重 + 当前字内进度 × 当前字权重」精确计算，钳制 0~1
- 每个字的扫过进度由 `getWordSweepProgress(w, w.startTime, currentTime)` 计算，写入字的 `--progress`
- **火花只在 `0 < progress < 1` 时渲染**，位置同样由 `--progress` 驱动——进度条尾部与火花零延迟同步，无 React 中间状态

### 样式定制（CSS 变量）

组件尺寸与视觉参数全部通过 CSS 变量暴露（作用域为容器 `.music-kit-karaoke-lyric-container`），支持两种覆盖方式：

**方式一：`className` 覆盖 CSS 变量**

```css | pure
.my-mobile-karaoke {
  --karaoke-current-font-size: 18px;
  --karaoke-next-font-size: 14px;
  --karaoke-bars-gap: 6px;
  --karaoke-padding-x: 10px;
}
```

**方式二：`style` 直接传 CSS 变量**

```tsx | pure
<KaraokeLyric
  lyric={yrc}
  currentTimeMs={currentTimeMs}
  style={
    {
      '--karaoke-current-font-size': '18px',
      '--karaoke-next-font-size': '14px',
    } as React.CSSProperties
  }
/>
```

CSS 变量一览：

| 变量                                                       | 默认值                                           | 说明                  |
| ---------------------------------------------------------- | ------------------------------------------------ | --------------------- |
| `--karaoke-padding-y` / `--karaoke-padding-x`              | `40px` / `24px`                                  | 容器内边距            |
| `--karaoke-gap`                                            | `24px`                                           | 双槽位间距            |
| `--karaoke-slot-min-height`                                | `50px`                                           | 槽位最小高度          |
| `--karaoke-bars-gap`                                       | `16px`                                           | 字级进度条间距        |
| `--karaoke-bar-height` / `--karaoke-bar-radius`            | `8px` / `4px`                                    | 进度条高度 / 圆角     |
| `--karaoke-bar-margin-bottom`                              | `16px`                                           | 进度条与文字间距      |
| `--karaoke-current-font-size` / `--karaoke-next-font-size` | `28px` / `26px`                                  | 当前行 / 下一行字号   |
| `--karaoke-letter-spacing`                                 | `2px`                                            | 字间距                |
| `--karaoke-spark-scale`                                    | `1`                                              | 火花缩放              |
| `--karaoke-track-bg` / `--karaoke-track-border`            | `rgba(255,255,255,.05)` / `rgba(255,255,255,.1)` | 进度条轨道背景 / 边框 |
| `--karaoke-track-backdrop`                                 | `blur(4px)`                                      | 轨道背景模糊          |
| `--karaoke-track-shadow`                                   | 内嵌 + 外投影组合                                | 轨道阴影              |
| `--karaoke-fill-glow`                                      | 内嵌 + 青色辉光组合                              | 进度填充辉光          |
| `--karaoke-text-shadow`                                    | `0 0 8px rgba(255,255,255,.3)`                   | 当前行文字阴影        |
| `--karaoke-next-text-shadow`                               | `0 2px 4px rgba(0,0,0,.8)`                       | 下一行文字阴影        |

**主题变量**（KTV 舞台配色，业务换色覆盖这组即可）：

| 变量                                               | 默认值                                         | 说明                       |
| -------------------------------------------------- | ---------------------------------------------- | -------------------------- |
| `--karaoke-bg`                                     | `#0b0c15`                                      | 容器背景色（氛围光晕底色） |
| `--karaoke-glow-primary` / `--karaoke-glow-accent` | `rgba(0,136,255,.15)` / `rgba(168,85,247,.15)` | 左右两侧氛围光晕           |
| `--karaoke-text`                                   | `#ffffff`                                      | 当前行文字颜色             |
| `--karaoke-text-muted`                             | `rgba(255,255,255,.5)`                         | 下一行文字颜色             |
| `--karaoke-highlight`                              | `#00e5ff`                                      | 已唱部分扫光颜色           |
| `--karaoke-fill-from` / `--karaoke-fill-to`        | `rgba(0,229,255,.8)` / `rgba(0,136,255,.9)`    | 进度填充渐变起止           |

> KTV 舞台风格自成一系（深色舞台风），**不随全局明暗主题切换**；换色只需覆盖上述 `--karaoke-*` 变量。

**移动端自动适配**：视口 ≤ 768px 时组件自动应用移动端变量值（内边距 / 字号 / 火花缩放缩减；`backdrop-filter` 与阴影降级为纯色半透明，降低移动端 WebView 性能开销；关闭火花呼吸动画省电；下一行改为左对齐）——无需手动处理，需要进一步微调时再按上述两种方式覆盖。

### 渲染性能

`CurrentLine` / `NextLine` / `ProgressSpark` 均为 `memo` 组件；高频 `currentTime` 更新只影响当前行组件，下一行内容不变时命中 memo。

### 使用场景

1. **KTV 跟唱**：配合 `AudioPlayer` / `useAudioPlayer`，从 `react-music-kit/hooks` 的 `usePlaybackTimeStore(selectPlaybackTimeMs)` 订阅毫秒时间后传入，YRC 歌词存在时优先展示舞台式双行跟唱
2. **沉浸式歌词页**：双行 + 火花 + 星星的组合适合全屏歌词场景；列表滚动场景请用 [Yrc](../Yrc/README.md) / [Lrc](../Lrc/README.md)
3. **MV / 歌词竖屏**：无滚动依赖，天然适配窄高容器

### 注意事项

- **时间由外部传入**：组件接收 `currentTimeMs` prop，不订阅任何 store。本仓库由页面订阅 [usePlaybackTimeStore](../../../store/README.md)（`useAudioPlayer` 的 rAF 同步写入）后传入；独立使用时自行提供毫秒时间或调用 `setCurrentTimeByMs` / `setCurrentTimeBySeconds` 写入时间 store 后订阅
- **切歌时时间会自动归零**：[useAudioPlayer](../../../hooks/useAudioPlayer/README.md) 切歌瞬间自动把高精度时间归零——配合 `lyric` 变化的重置逻辑，新歌开头不会闪现旧歌的歌词位置
- **逐字效果依赖词级时间轴**：YRC / Enhanced LRC 带每字时间信息时逐字扫光与火花定位；纯 LRC 等无词级时间轴时每行退化为整行单字（整行进度 + 均分权重，仍可展示）
- **固定双行、无手动滚动**：本组件没有滚动容器与用户滚动打断逻辑，展示范围就是两行；需要完整歌词滚动请用 [Yrc](../Yrc/README.md)
- **样式依赖组件内置 style.less**：`--progress` / `--grow-ratio` 逐字进度变量由组件样式消费，引入组件即自动带样式；尺寸类 CSS 变量（`--karaoke-*`）见「样式定制」，覆盖优先级为 `style` 内联 > `className` > 内置默认
- **解析容错**：`parseLyric` 抛错时降级为空列表（仅 `console.error`），组件渲染空容器、不会崩溃
- **SSR 安全**：解析与定位均为纯计算（`useMemo`），无浏览器 API 依赖，服务端渲染安全
