---
title: Icon 图标
order: 1
nav:
  title: 组件
  order: 1
group:
  title: 通用
  order: 4
---

# Icon 图标

## 何时使用

`Icon` 内置 **40 个 SVG 图标**（播放控制、音量、播放模式、箭头、列表操作、音质角标、锁定、通用操作等），提供两种使用方式：

- **统一入口 `<Icon type="..." />`**：`type` 来自数据 / 状态时使用，如 `<Icon type={playing ? 'pause-circle' : 'play-circle'} />`；
- **按需导入**：`import { PlayCircle } from 'react-music-kit/Icon'`，静态场景 tree-shaking 更友好；
- **颜色继承**：所有图标使用 `currentColor`，颜色随 `color` 样式继承；
- **尺寸控制**：SVG 自带默认尺寸（常规 24×24，角标类 40~48×24），通过外层容器或 CSS 控制实际大小。

适合播放器控制条、播放列表操作按钮、音质 / 直播角标、锁定开关等场景；组件库内部（AudioPlayer 等）的同类图标也可以直接复用。

## 代码演示

### 全部图标

展示 `IconMap` 中全部 40 个图标（分类展示，新增图标会自动归入「其他」分组）：

<code src="./demo/basic.tsx"></code>

## API

### Icon（动态入口）

| 参数        | 说明                                                                         | 类型                  | 默认值   |
| ----------- | ---------------------------------------------------------------------------- | --------------------- | -------- |
| `type`      | 图标名称（`IconMap` 的 key，见下方图标列表）；未知名称返回 `null` 并开发告警 | `string`              | **必填** |
| `title`     | 悬浮提示（渲染在 `span` 的 `title` 上）                                      | `string`              | -        |
| `className` | 追加类名（合并到 `.svg-icon` 上，可用于覆盖尺寸 / 颜色）                     | `string`              | -        |
| `onClick`   | 点击回调（绑定在外层 `span` 上）                                             | `() => void`          | -        |
| `style`     | 内联样式（作用于内部 `svg` 元素，可直接覆盖尺寸 / 颜色）                     | `React.CSSProperties` | -        |

### 类型定义

```ts
import type { IconProps } from 'react-music-kit/Icon';
import type { IconType } from 'react-music-kit/Icon';

/** 所有 Icon 子组件与 <Icon> 动态入口共用的 Props */
export interface IconProps {
  /** 悬浮提示（渲染在 span 的 title 上） */
  title?: string;
  /** 追加类名（合并到 .svg-icon 上） */
  className?: string;
  /** 点击回调（绑定在外层 span 上） */
  onClick?: () => void;
  /** 内联样式（作用于内部 svg 元素，可直接覆盖尺寸 / 颜色） */
  style?: React.CSSProperties;
}

/** 图标类型：IconMap 的 key 联合类型 */
export type IconType =
  // 播放控制
  | 'play-circle'
  | 'pause-circle'
  | 'prev'
  | 'next'
  | 'play-outlined'
  | 'pause-outlined'
  // 音量
  | 'volume'
  | 'volume-mute'
  // 播放模式
  | 'single'
  | 'order'
  | 'random'
  | 'loop'
  // 列表 / 操作
  | 'music-list'
  | 'add'
  | 'like'
  | 'download'
  | 'delete'
  | 'comment'
  | 'close'
  // 箭头
  | 'arrow-down'
  | 'arrow-up'
  | 'arrow-left'
  | 'arrow-right'
  // 音质 / 状态角标
  | 'zhibo-live'
  | 'dujia'
  | 'hq'
  | 'sq'
  | 'wusun'
  | 'mv'
  | 'new'
  | 'vip'
  // 锁定
  | 'locked'
  | 'unlocked'
  // 其他
  | 'share'
  | 'history'
  | 'lyric'
  | 'search'
  | 'setting'
  | 'album'
  | 'collect';

/** 动态入口 Props：type 必填，其余透传给具体图标组件 */
export interface DynamicIconProps extends IconProps {
  type: string;
}
```

### 按需导入

每个图标组件都是独立命名导出，从 `react-music-kit/Icon` 引入：

```tsx | pure
import {
  Add,
  ArrowLeft,
  Close,
  Download,
  History,
  Like,
  Locked,
  Loop,
  OrderList,
  PauseCircle,
  PlayCircle,
  Random,
  Search,
  Setting,
  Share,
  Single,
  SkipNext,
  SkipPrev,
  Volume,
  VolumeMute,
  ZhiboLive,
  // ...其余图标同理
} from 'react-music-kit/Icon';

<PlayCircle onClick={handlePlay} />
<VolumeMute className="my-muted" />
<ZhiboLive /> {/* 直播角标 */}
```

### 图标列表

| `type`           | 说明             | 组件            | 默认尺寸 |
| ---------------- | ---------------- | --------------- | -------- |
| `play-circle`    | 播放             | `PlayCircle`    | 24×24    |
| `pause-circle`   | 暂停             | `PauseCircle`   | 24×24    |
| `prev`           | 上一首           | `SkipPrev`      | 24×24    |
| `next`           | 下一首           | `SkipNext`      | 24×24    |
| `play-outlined`  | 播放（描边版）   | `PlayOutlined`  | 24×24    |
| `pause-outlined` | 暂停（描边版）   | `PauseOutlined` | 24×24    |
| `volume`         | 音量             | `Volume`        | 24×24    |
| `volume-mute`    | 静音             | `VolumeMute`    | 24×24    |
| `single`         | 单曲循环         | `Single`        | 24×24    |
| `order`          | 顺序播放         | `OrderList`     | 24×24    |
| `random`         | 随机播放         | `Random`        | 24×24    |
| `loop`           | 列表循环         | `Loop`          | 24×24    |
| `music-list`     | 歌曲列表         | `MusicList`     | 24×24    |
| `add`            | 添加             | `Add`           | 24×24    |
| `like`           | 收藏             | `Like`          | 24×24    |
| `download`       | 下载             | `Download`      | 24×24    |
| `delete`         | 删除             | `Delete`        | 24×24    |
| `comment`        | 评论             | `Comment`       | 24×24    |
| `close`          | 关闭             | `Close`         | 24×24    |
| `arrow-down`     | 向下箭头         | `ArrowDown`     | 24×24    |
| `arrow-up`       | 向上箭头         | `ArrowUp`       | 24×24    |
| `arrow-left`     | 向左箭头         | `ArrowLeft`     | 24×24    |
| `arrow-right`    | 向右箭头         | `ArrowRight`    | 24×24    |
| `zhibo-live`     | 直播角标         | `ZhiboLive`     | 48×24    |
| `dujia`          | 「独家」角标     | `Dujia`         | 42×24    |
| `hq`             | HQ 音质角标      | `Hq`            | 40×24    |
| `sq`             | SQ 音质角标      | `Sq`            | 40×24    |
| `wusun`          | 「无损」音质角标 | `Wusun`         | 42×24    |
| `mv`             | MV 角标          | `Mv`            | 40×24    |
| `new`            | 「新」角标       | `New`           | 46×24    |
| `vip`            | VIP 角标         | `Vip`           | 42×24    |
| `locked`         | 锁定             | `Locked`        | 24×24    |
| `unlocked`       | 解锁             | `Unlocked`      | 24×24    |
| `share`          | 分享             | `Share`         | 24×24    |
| `history`        | 播放历史         | `History`       | 24×24    |
| `lyric`          | 歌词             | `Lyric`         | 24×24    |
| `search`         | 搜索             | `Search`        | 24×24    |
| `setting`        | 设置             | `Setting`       | 24×24    |
| `album`          | 专辑/唱片        | `Album`         | 24×24    |
| `collect`        | 收藏             | `Collect`       | 24×24    |

## 说明

### 目录结构

| 文件                             | 职责                                                                    |
| -------------------------------- | ----------------------------------------------------------------------- |
| [index.tsx](index.tsx)           | 统一入口：`IconMap` 图标映射、`<Icon>` 动态入口、全部按需导出、类型导出 |
| [types.ts](types.ts)             | `IconProps` 通用 Props 类型                                             |
| [style.less](style.less)         | 基础样式（`.svg-icon` 尺寸 100%、`currentColor`、指针样式）             |
| 各图标 `.tsx` 文件               | 单个 SVG 图标组件（默认导出，`classNames` 合并 `icon_xxx` 类名）        |
| [demo/basic.tsx](demo/basic.tsx) | 全部图标分类展示 demo                                                   |

### 核心机制

- **动态入口**：`<Icon type>` 通过 `IconMap` 查表渲染对应组件；`type` 为空或未命中时返回 `null`（开发环境输出告警），不会抛错——适合数据驱动的图标场景；
- **颜色继承**：所有 SVG 使用 `stroke="currentColor"` / `fill="currentColor"`，颜色随父级 `color` 继承，`.svg-icon` 也显式声明了 `color: currentColor`；
- **尺寸控制**：图标本身带默认尺寸属性（常规 24×24，角标类 40~48×24），实际大小建议通过外层容器控制（`.svg-icon` 声明了 `width/height: 100%`，SVG 会随容器缩放）；
- **事件与提示**：`title` 渲染在 `span.title` 上，`onClick` 绑定在外层 `span`，点击热区包含整个图标。

### 注意事项

- **未命中的 `type` 返回 `null`**：请确保 `type` 来自 `IconType` 联合类型或运行时校验，避免生产环境图标静默缺失；
- **角标类图标带文字**（`zhibo-live` / `dujia` / `hq` / `sq` / `wusun` / `mv` / `new` / `vip`）：内部使用 `<text>` 渲染文字，依赖系统字体（Arial / PingFang SC 等），缩放时按 `viewBox` 等比缩放；
- **部分图标含固定色细节**：`locked` 的锁孔、`comment` 的气泡圆点使用固定深色填充，深色背景下可通过 `className` 覆盖样式调整；
- **样式自动引入**：`index.tsx` 已引入 `style.less`，引入组件即带样式（构建产物中会编译为 CSS 并自动加载）；
- **SSR 安全**：纯 SVG 静态渲染，无浏览器 API 依赖，服务端渲染安全。
