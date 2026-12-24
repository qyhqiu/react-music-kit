---
title: Icon 图标
order: 1
nav:
  title: 组件
  order: 1
group:
  title: 通用
  order: 4
mobile: false
---

# Icon 图标

## 何时使用

`Icon` 内置 **63 个 SVG 图标**（播放控制、音量、播放模式、箭头、列表操作、音质角标、锁定、通用操作、可切换状态图标等），提供两种使用方式：

- **统一入口 `<Icon type="..." />`**：`type` 来自数据 / 状态时使用，如 `<Icon type={playing ? 'pause-circle' : 'play-circle'} />`；
- **按需导入**：`import { PlayCircle } from 'react-music-kit/icons'`，静态场景 tree-shaking 更友好；
- **颜色继承**：所有图标默认使用 `currentColor` 随父级 `color` 继承，也可通过 `color` 属性覆盖描边 / 填充色；
- **状态切换**：7 个「可操作」图标（如 `wave-playing` / `lock-to-unlocked` / `like-to-disLike`）支持 `active` 状态切换与内置动画；
- **文本图标**：`comment-count` 等图标支持 `text` 属性渲染自定义文本（默认「3k」）；
- **尺寸控制**：SVG 自带默认尺寸（常规 24×24，角标类 40~48×24），通过外层容器、`style` 或 `className` 控制实际大小。

适合播放器控制条、播放列表操作按钮、音质 / 直播角标、锁定 / 收藏等可切换状态按钮等场景；组件库内部（AudioPlayer 等）的同类图标也可以直接复用。

## 代码演示

### 全部图标

展示 `IconMap` 中全部 63 个图标：静态图标点击可**复制对应 `<Icon type="..." />` 代码**；`wave-playing` / `play-to-pause-outlined` / `play-to-pause-circle` / `lock-to-unlocked` / `like-to-disLike` / `favorite-star` 等可操作图标点击**切换 `active` 状态并展示动画**：

<code src="./demo/basic.tsx"></code>

## API

### Icon（动态入口）

| 参数          | 说明                                                                             | 类型                  | 默认值           |
| ------------- | -------------------------------------------------------------------------------- | --------------------- | ---------------- |
| `type`        | 图标名称（`IconMap` 的 key，见下方图标列表）；未知名称返回 `null` 并开发告警     | `string`              | **必填**         |
| `className`   | 追加类名（合并到 `.music-kit_svg-icon` 上，可用于覆盖尺寸 / 颜色）               | `string`              | -                |
| `onClick`     | 点击回调（绑定在外层 `span` 上）                                                 | `() => void`          | -                |
| `style`       | 内联样式（作用于内部 `svg` 元素，可直接覆盖尺寸 / 颜色，优先级高于 `className`） | `React.CSSProperties` | -                |
| `color`       | 描边 / 填充颜色（默认 `currentColor`，随父级 `color` 继承）                      | `string`              | `"currentColor"` |
| `active`      | 状态切换（动画切换），仅对内置动画的可操作图标生效                               | `boolean`             | `false`          |
| `activeColor` | 激活状态颜色 / 填充颜色（仅对内置动画的可操作图标生效）                          | `string`              | -                |
| `text`        | 文本内容（仅对带文本的图标生效，如 `comment-count`）                             | `string`              | 图标内置默认值   |

### 类型定义

```ts
import type { IconProps } from 'react-music-kit/icons';
import type { IconType } from 'react-music-kit/icons';

/** 图标组件通用 Props：所有 Icon 子组件与 <Icon> 动态入口共用 */
export type IconProps = {
  /** 追加类名（合并到 .music-kit_svg-icon 上，可用于覆盖尺寸 / 颜色） */
  className?: string;
  /** 点击回调（绑定在外层 span 上） */
  onClick?: () => void;
  /** 内联样式（作用于内部 svg 元素，可直接覆盖尺寸 / 颜色，优先级高于 className） */
  style?: React.CSSProperties;
  /** 颜色 stroke、fill */
  color?: string;

  /** 状态切换（动画切换），如果这个 svg 有动画 */
  active?: boolean;
  /** 激活状态颜色 / 填充颜色，如果这个 svg 有动画 */
  activeColor?: string;

  /** text 文本 */
  text?: string;
};

/** 动态入口 Props：type 必填，其余透传给具体图标组件 */
export interface DynamicIconProps extends IconProps {
  type: string;
}
```

### 按需导入

每个图标组件都是独立命名导出，从 `react-music-kit/icons` 引入：

```tsx | pure
import {
  Add,
  Clock,
  Close,
  Download,
  Downloaded,
  FolderAdd,
  History,
  Info,
  Like,
  LikeFill,
  Loop,
  MusicList,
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
  WavePlaying,
  ZhiboLive,
  // ...其余图标同理
} from 'react-music-kit/icons';

<PlayCircle onClick={handlePlay} />
<LikeFill color="#ff4d4f" />
<WavePlaying active={playing} onClick={onTogglePlay} />
<CommentCount text="1.2w" />
```

### 图标列表

| `type`                   | 说明                      | 组件                 | 默认尺寸 |
| ------------------------ | ------------------------- | -------------------- | -------- |
| `play-circle`            | 播放                      | `PlayCircle`         | 24×24    |
| `pause-circle`           | 暂停                      | `PauseCircle`        | 24×24    |
| `play-solid`             | 播放(实心)                | `PlaySolid`          | 24×24    |
| `pause-solid`            | 暂停(实心)                | `PauseSolid`         | 24×24    |
| `prev`                   | 上一首                    | `SkipPrev`           | 24×24    |
| `next`                   | 下一首                    | `SkipNext`           | 24×24    |
| `play-outlined`          | 播放（描边版）            | `PlayOutlined`       | 24×24    |
| `pause-outlined`         | 暂停（描边版）            | `PauseOutlined`      | 24×24    |
| `volume`                 | 音量                      | `Volume`             | 24×24    |
| `volume-mute`            | 静音                      | `VolumeMute`         | 24×24    |
| `single`                 | 单曲循环                  | `Single`             | 24×24    |
| `order`                  | 顺序播放                  | `OrderList`          | 24×24    |
| `random`                 | 随机播放                  | `Random`             | 24×24    |
| `loop`                   | 列表循环                  | `Loop`               | 24×24    |
| `music-list`             | 歌曲列表                  | `MusicList`          | 24×24    |
| `add`                    | 添加                      | `Add`                | 24×24    |
| `like`                   | 收藏                      | `Like`               | 24×24    |
| `like-fill`              | 收藏（实心）              | `LikeFill`           | 24×24    |
| `download`               | 下载                      | `Download`           | 24×24    |
| `delete`                 | 删除                      | `Delete`             | 24×24    |
| `comment`                | 评论                      | `Comment`            | 24×24    |
| `close`                  | 关闭                      | `Close`              | 24×24    |
| `arrow-down`             | 向下箭头                  | `ArrowDown`          | 24×24    |
| `arrow-up`               | 向上箭头                  | `ArrowUp`            | 24×24    |
| `arrow-left`             | 向左箭头                  | `ArrowLeft`          | 24×24    |
| `arrow-right`            | 向右箭头                  | `ArrowRight`         | 24×24    |
| `zhibo-live`             | 直播角标                  | `ZhiboLive`          | 48×24    |
| `dujia`                  | 「独家」角标              | `Dujia`              | 42×24    |
| `hq`                     | HQ 音质角标               | `Hq`                 | 40×24    |
| `sq`                     | SQ 音质角标               | `Sq`                 | 40×24    |
| `wusun`                  | 「无损」音质角标          | `Wusun`              | 42×24    |
| `mv`                     | MV 角标                   | `Mv`                 | 40×24    |
| `new`                    | 「新」角标                | `New`                | 46×24    |
| `vip`                    | VIP 角标                  | `Vip`                | 42×24    |
| `locked`                 | 锁定                      | `Locked`             | 24×24    |
| `unlocked`               | 解锁                      | `Unlocked`           | 24×24    |
| `share`                  | 分享                      | `Share`              | 24×24    |
| `history`                | 播放历史                  | `History`            | 24×24    |
| `lyric`                  | 歌词                      | `Lyric`              | 24×24    |
| `lyric-1`                | 歌词（变体）              | `Lyric1`             | 24×24    |
| `search`                 | 搜索                      | `Search`             | 24×24    |
| `setting`                | 设置                      | `Setting`            | 24×24    |
| `album`                  | 专辑 / 唱片               | `Album`              | 24×24    |
| `collect`                | 收藏（星形）              | `Collect`            | 24×24    |
| `comment-count`          | 评论数（带文本）          | `CommentCount`       | 24×24    |
| `collect-fill`           | 收藏（星形实心）          | `CollectFill`        | 24×24    |
| `info`                   | 信息                      | `Info`               | 24×24    |
| `folder-add`             | 新建歌单                  | `FolderAdd`          | 24×24    |
| `downloaded`             | 已下载                    | `Downloaded`         | 24×24    |
| `tv-play`                | 视频播放                  | `TvPlay`             | 24×24    |
| `music-wave`             | 音浪                      | `MusicWave`          | 24×24    |
| `headphones-wave`        | 耳机音浪                  | `HeadphonesWave`     | 24×24    |
| `clock`                  | 时钟                      | `Clock`              | 24×24    |
| `device-switch`          | 设备切换                  | `DeviceSwitch`       | 24×24    |
| `speedometer`            | 码表 / 音质               | `Speedometer`        | 24×24    |
| `singer`                 | 歌手                      | `Singer`             | 24×24    |
| `wave-playing`           | 播放波浪（可切换动画）    | `WavePlaying`        | 24×24    |
| `play-to-pause-outlined` | 播放 ⇄ 暂停（描边动画）   | `Play2PauseOutlined` | 24×24    |
| `play-to-pause-circle`   | 播放 ⇄ 暂停（圆环动画）   | `Play2PauseCircle`   | 24×24    |
| `play-to-pause-solid`    | 播放 ⇄ 暂停（实心动画）   | ` Play2PauseSolid`   | 24×24    |
| `lock-to-unlocked`       | 锁定 ⇄ 解锁（切换动画）   | `Lock2Unlocked`      | 24×24    |
| `like-to-disLike`        | 喜欢 ⇄ 不喜欢（切换动画） | `Like2DisLike`       | 24×24    |
| `favorite-star`          | 收藏星标（切换动画）      | `FavoriteStar`       | 24×24    |

## 说明

### 目录结构

| 文件                             | 职责                                                                    |
| -------------------------------- | ----------------------------------------------------------------------- |
| [index.tsx](index.tsx)           | 统一入口：`IconMap` 图标映射、`<Icon>` 动态入口、全部按需导出、类型导出 |
| [types.ts](types.ts)             | `IconProps` 通用 Props 类型                                             |
| [style.less](style.less)         | 基础样式（`.music-kit_svg-icon` 尺寸 100%、`currentColor`、指针样式）   |
| 各图标 `.tsx` 文件               | 单个 SVG 图标组件（默认导出，`classNames` 合并 `icon_xxx` 类名）        |
| [demo/basic.tsx](demo/basic.tsx) | 全部图标分类展示 demo（静态图标点击复制代码、可操作图标点击切换状态）   |

### 核心机制

- **动态入口**：`<Icon type>` 通过 `IconMap` 查表渲染对应组件；`type` 为空或未命中时返回 `null`（开发环境输出告警），不会抛错——适合数据驱动的图标场景；
- **颜色继承与覆盖**：SVG 描边 / 填充默认 `currentColor`，随父级 `color` 继承；需要自定义时传 `color` 属性（如 `<LikeFill color="#ff4d4f" />`）；
- **状态切换（`active`）**：可操作图标（`wave-playing` / `play-to-pause-*` / `lock-to-unlocked` / `like-to-disLike` / `favorite-star`）内置两种状态的 SVG 切换动画，`active` 受控切换，同时输出 `aria-pressed` / `aria-label` 语义；`activeColor` 可指定激活态颜色；
- **文本图标（`text`）**：`comment-count` 等图标在 SVG 内渲染 `<text>`，通过 `text` 属性传入内容（默认「3k」），随 `color` 着色；
- **尺寸控制**：图标本身带默认尺寸属性（常规 24×24，角标类 40~48×24），实际大小建议通过外层容器控制（`.music-kit_svg-icon` 声明了 `width/height: 100%`，SVG 会随容器缩放）；
- **事件与提示**：`onClick` 绑定在外层 `span`，点击热区包含整个图标。

### 注意事项

- **未命中的 `type` 返回 `null`**：请确保 `type` 来自 `IconType` 联合类型或运行时校验，避免生产环境图标静默缺失；
- **角标类图标带文字**（`zhibo-live` / `dujia` / `hq` / `sq` / `wusun` / `mv` / `new` / `vip`）：内部使用 `<text>` 渲染固定文字，依赖系统字体（Arial / PingFang SC 等），缩放时按 `viewBox` 等比缩放；
- **`text` 只对带文本的图标生效**：如 `comment-count`（默认「3k」）；其他图标传入 `text` 会被忽略；
- **`active` / `activeColor` 只对可操作图标生效**：普通静态图标传入后无效果；可操作图标建议受控使用（配合 `onClick` 切换外部状态）；
- **样式自动引入**：`index.tsx` 已引入 `styles/variables.less` / `style.less`，引入组件即带样式（构建产物中会编译为 CSS 并自动加载）；
- **SSR 安全**：纯 SVG 静态渲染，无浏览器 API 依赖，服务端渲染安全。
