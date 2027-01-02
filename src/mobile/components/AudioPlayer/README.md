---
title: AudioPlayer 播放器
order: 2
nav:
  title: Mobile
  order: 1
group:
  title: 播放器
  order: 1
---

# AudioPlayer 播放器 Mobile

## 何时使用

`AudioPlayer` 是**移动端业务层完整播放器组件**，内部基于 [useAudioPlayer](../../../hooks/useAudioPlayer/README.md) + [Zustand store](../../../store/README.md) 编排，UI 实现依赖 `antd-mobile`。

> PC 端请使用 [react-music-kit/pc/AudioPlayer](../../../pc/components/AudioPlayer/README.md)（或根入口 `react-music-kit`）。

- **内置预设**：`type="default"`（默认）渲染移动端完整控制条（进度条 + 分栏时间 + 上一首/播放/下一首 + 模式 + 播放列表，底部 `SafeArea` 安全区适配）；`type="mini"` 渲染迷你条（封面 + 歌名歌手 + 播放 + 列表 + 细进度条）；`type="none"` 仅渲染 `children`
- **空列表启动**：`defaultPlayList` 可选——不传时列表为空，运行时通过 `addSongsAndPlay` / `addToPlaylist` 等列表操作填充后，播放列表自然有值
- **自由组装**：传入 `children` 即完全自定义；所有子组件挂在 `AudioPlayer.*` 命名空间上，可单独取用
- **多实例隔离**：通过 `audioId` 隔离播放器 store / 物理 store / 时间 store / 控制器，多个播放器可共存
- **配套 Hooks**：从 `react-music-kit/hooks` 导出 `usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` / `usePlayerActions`，业务组件可按需订阅状态、获取全局操作；选择器从 `react-music-kit/selectors` 导入
- **播放列表**：PlayListControl（列表入口 + `antd-mobile` Popup 底部弹层）与独立 PlayList（BetterScroll 列表主体，支持常驻/弹窗两种形态、`renderItem` / 细粒度插槽定制，切歌 / 删除 / 清空 / 自动滚动）
- **与 [Audio](../Audio/README.md) 的分工**：`Audio` 是单个音源的通用 UI；`AudioPlayer` 管播放列表、播放模式、取播放地址、全局控制等业务逻辑

## 代码演示

### 基础用法（默认预设）

<code src="./demo/basic.tsx"></code>

### 迷你条预设（`type="mini"`）

`type="mini"` 渲染迷你播放条（封面 + 歌名歌手 + 播放按钮 + 列表入口 + 细进度条 + 底部安全区），适合页面底部常驻的迷你播放器场景：

<code src="./demo/mini.tsx"></code>

### 模式切换 Toast 提示（`showTips`）

切换播放模式后通过 `antd-mobile` `Toast` 提示当前模式名称（如「已切换为『单曲循环』」）：

<code src="./demo/loop-mode-switch-tips.tsx"></code>

### 结合歌词组件（`Lrc` / `Yrc` / `KaraokeLyric`）

`AudioPlayer` 的 rAF 高精度时间写入 time store，订阅 `selectPlaybackTimeMs` 后传给歌词组件即可联动：

<code src="./demo/lyrics.tsx"></code>

### 结合频谱可视化（`AudioVisualizer`）

通过 `usePlayerPhysicalStore(selectAudioEl)` 取真实 `audio` 元素，并给 `AudioPlayer` 传 `crossOrigin="anonymous"`（同时资源服务器需返回 CORS 头）：

<code src="./demo/visualizer.tsx"></code>

### 快照：进度记忆 / 恢复上次播放

`getSnapshot` / `restoreSnapshot` 经 **`onReady`** 获取（与挂载生命周期对齐，业务可长期持有）：**恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播**（`autoPlay: true` 尝试续播、false（默认）只更新 UI）；续播被浏览器策略拦截时触发 `autoPlayBlocked` 业务事件（经 `onEvent` 监听）。持久化（存储 key、介质、保存时机、账号隔离）全在业务侧——移动 H5 的 `beforeunload` 不可靠，demo 用 `pagehide` + `visibilitychange` 兜底保存：

<code src="./demo/snapshot.tsx"></code>

## API

### Props（`AudioPlayerProps`）

`AudioPlayerProps` 继承 `IPlayerProps`，并追加 UI 配置：

| 参数                | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 类型                                                                                                                                                                 | 默认值          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `service`           | 播放地址服务；第二参数 `options.signal` 用于切歌 / 卸载时取消请求（写法见 [useAudioPlayer 文档](../../../hooks/useAudioPlayer/README.md#service-与-abortsignal取链服务写法)）；返回 `null`/`undefined` 视为无地址（暂停并停止播放意图）                                                                                                                                                                                                                               | `(song: SongItem, options?: { signal?: AbortSignal }) => Promise<string \| null \| undefined>`                                                                       | **必填**        |
| `audioId`           | 播放器实例 ID / **命名空间**：任意字符串，隔离 player store / physical store / time store / 控制器，持久化 key 为 `player-store_${audioId}`。**建议按业务维度自由组装**（如 `user:${userId}:main` 按账号隔离、`page:home:mini` 页面内多实例），不同值即不同命名空间、互不干扰                                                                                                                                                                                         | `string`                                                                                                                                                             | `"__default__"` |
| `defaultPlayList`   | 初始播放列表（合并进已有列表；无有效当前歌曲时自动选中第一首用于预加载，不改变播放意图）。**可不传**——不传时列表为空，运行时通过 `addSongsAndPlay` / `addToPlaylist` 填充                                                                                                                                                                                                                                                                                             | `SongItem[]`                                                                                                                                                         | `[]`            |
| `className`         | 追加到根容器 `.music-kit-mobile-audio-player-root` 的类名                                                                                                                                                                                                                                                                                                                                                                                                             | `string`                                                                                                                                                             | -               |
| `style`             | 根容器内联样式                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `React.CSSProperties`                                                                                                                                                | -               |
| `children`          | 传入即完全自定义布局（可组合内置子组件或自定义组件）；不传则渲染默认控制条                                                                                                                                                                                                                                                                                                                                                                                            | `React.ReactNode`                                                                                                                                                    | -               |
| `type`              | 预设布局：`"default"` 完整控制条 / `"mini"` 迷你条 / `"none"` 仅渲染 `children`                                                                                                                                                                                                                                                                                                                                                                                       | `"mini" \| "default" \| "none"`                                                                                                                                      | `"default"`     |
| `behaviors`         | 业务行为开关（与底层媒体配置解耦，按能力分组）：`fade`（淡入淡出，`curve` 支持 `linear` / `equal-power`）/ `eq`（均衡器：三段快捷 / 任意频段 / 内置预设，需 CORS）/ `interruption`（系统音频打断）/ `mediaSession`（锁屏 / 媒体键）/ `preloadNext`（下一首预加载；`enabled: false` 只关主动预取、缓存保留，`cacheTtlMs <= 0` 才彻底禁用缓存复用）/ `network`（网络恢复与取链重试）/ `wakeLock`（屏幕唤醒锁）/ `history`（播放历史入库阈值，达标才触发 `played` 事件） | `IPlayerBehaviors`                                                                                                                                                   | `{}`            |
| `timeScale`         | 快进/快退间隔（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `number`                                                                                                                                                             | `15`            |
| `h5`                | 透传底层：`<audio>` 标签模式                                                                                                                                                                                                                                                                                                                                                                                                                                          | `boolean`                                                                                                                                                            | `false`         |
| `crossOrigin`       | 透传底层：跨域模式（需要频谱分析时传 `anonymous`，且资源服务器需返回 CORS 头）                                                                                                                                                                                                                                                                                                                                                                                        | `"" \| "anonymous" \| "use-credentials"`                                                                                                                             | -               |
| `autoPlay`          | 透传底层：首次挂载自动播放（受浏览器策略限制）。**同时决定 `restoreSnapshot` 是否续播**：true 尝试续播到快照位置（被浏览器拦截触发 `autoPlayBlocked` 事件），false（默认）只更新 UI 状态不续播                                                                                                                                                                                                                                                                        | `boolean`                                                                                                                                                            | `false`         |
| `loop`              | **被内部接管**：恒等于 `playMode === "single"`，传入不生效                                                                                                                                                                                                                                                                                                                                                                                                            | `boolean`                                                                                                                                                            | `false`         |
| `preload`           | 透传底层：预加载策略                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `"none" \| "metadata" \| "auto"`                                                                                                                                     | `"auto"`        |
| `volume`            | **被内部接管**：音量以 store 中持久化的用户音量为准（初始默认 `0.3`），传入不生效                                                                                                                                                                                                                                                                                                                                                                                     | `number`                                                                                                                                                             | -               |
| `muted`             | 透传底层：初始静音                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `boolean`                                                                                                                                                            | `false`         |
| `playbackRate`      | 透传底层：初始倍速（0.25 ~ 4）                                                                                                                                                                                                                                                                                                                                                                                                                                        | `number`                                                                                                                                                             | `1`             |
| `preservesPitch`    | 透传底层：变速是否保持音调                                                                                                                                                                                                                                                                                                                                                                                                                                            | `boolean`                                                                                                                                                            | `true`          |
| `sourceType`        | 透传底层：源类型策略；`auto` 会按 `.m3u8` 自动选择 HLS 适配器                                                                                                                                                                                                                                                                                                                                                                                                         | `"auto" \| "native" \| "hls"`                                                                                                                                        | `"auto"`        |
| `sourceAdapter`     | 透传底层：自定义源适配器（优先于 `sourceType`）                                                                                                                                                                                                                                                                                                                                                                                                                       | `SourceAdapter`                                                                                                                                                      | -               |
| `liveEdgeThreshold` | 透传底层：距直播边缘多少秒内视为 `isAtLiveEdge`                                                                                                                                                                                                                                                                                                                                                                                                                       | `number`                                                                                                                                                             | `5`             |
| `onEvent`           | 统一播放生命周期事件：`play` / `pause` / `ended` / `error` / `seek` / `songChange` / `modeChange` / `buffering` / `bufferingEnd` / `ready` / `seeking` / `seeked` / `rateChange` / `volumeChange` / `durationChange` / `loading` / `retry` / `loaded` / `played` / `autoPlayBlocked` / `media`（底层离散媒体事件统一包装为 `media`，不单独暴露 `onMediaEvent`）（快捷回调 `onPlay` / `onPause` / `onEnded` / `onSeek` / `onSongChange` / `onModeChange` 同样会触发）  | `(event: PlayerEvent) => void`                                                                                                                                       | -               |
| `onReady`           | 快照操作就绪回调（挂载后触发，audioId 变化重新触发）：转发 `{ audioId, getSnapshot, restoreSnapshot }`——**快照读写的组件场景入口**（命令操作走 `usePlayerActions`，快照走 `onReady`）；业务可长期持有收到的函数，持久化（存储/保存时机/账号隔离）自行实现。⚠️ `restoreSnapshot` 恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播；快照含 `duration` 兜底；续播被浏览器拦截时触发 `autoPlayBlocked` 业务事件（经 `onEvent` 监听）                           | `(ctx: { audioId: string; getSnapshot: () => PlayerSnapshot; restoreSnapshot: (snapshot: Partial<PlayerSnapshot>, opts?: RestoreSnapshotOptions) => void }) => void` | -               |
| `onLoadError`       | 取链最终失败回调（重试耗尽后触发）                                                                                                                                                                                                                                                                                                                                                                                                                                    | `(song: SongItem, error: unknown, attempts: number) => void`                                                                                                         | -               |
| `onTimeUpdate`      | 透传底层：播放进度回调（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                          | `(time: number) => void`                                                                                                                                             | -               |

> `volume` / `loop` 会被内部逻辑接管：音量以 store 为准，`loop` 恒等于 `playMode === "single"`，传入不生效（详见 [useAudioPlayer 文档](../../../hooks/useAudioPlayer/README.md#注意事项)）。

### 类型定义

```ts
import type { IPlayerProps } from 'react-music-kit';
// PlayListProps / SongListItemProps 也可从子路径导入：
// import type { PlayListProps, SongListItemProps } from 'react-music-kit/mobile/AudioPlayer';

export interface AudioPlayerProps extends IPlayerProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  /** 展示形式，默认 "default" */
  type?: AudioPlayerType;
}

export interface AudioPlayerComponent extends React.FC<AudioPlayerProps> {
  PlayButton: typeof PlayButton;
  PrevButton: typeof PrevButton;
  NextButton: typeof NextButton;
  ProgressBar: typeof ProgressBar;
  AlbumCover: typeof AlbumCover;
  SongInfo: typeof SongInfo;
  ModeButton: typeof ModeButton;
  PlayListControl: typeof PlayListControl;
  PlayList: typeof PlayList;
  TimeDisplay: typeof TimeDisplay;
}
```

### 播放列表操作速览（`IPlaylistActions`）

8 个列表操作的类型统一来自 `src/types/player/player-state.ts` 的 `IPlaylistActions`，可通过 `usePlayerActions()` / `useAudioPlayer` 返回值 / 全局 `usePlayerActions(audioId)` 调用（与 store action 是同一批函数，**无需直接依赖底层 store 方法**）：

| 方法                                   | 语义                                                                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addSongsAndPlay(songs)`               | **播放全部**：合并进播放列表（按 id 去重）+ 当前播放目标设为传入列表的第 1 首 + 意图置为播放。适合「播放全部」按钮、空列表首次填充即播                                             |
| `addToPlaylist(songs)`                 | **仅追加歌曲，不改变播放意图**；**无有效当前歌曲时自动选中列表第一首**（用于底层预加载，用户点播放时立刻响应）。适合「添加到播放列表」、首次初始化列表场景（全部重复时不更新引用） |
| `switchToPlaylistSong(song)`           | 播放单曲：不在列表则加入，切换目标 ID，意图置为播放。不发起请求/不动 DOM，`useAudioPlayer` 对账后自动接管加载与播放                                                                |
| `removeFromPlaylist(id)`               | 移除单曲；移除的是当前歌曲时**自动接位**（切到原下一首；列表空则停止并重置意图）                                                                                                   |
| `clearPlaylist()`                      | 清空列表 + 清空当前歌曲 + 播放意图置为 false                                                                                                                                       |
| `insertToPlaylist(songs, index)`       | **指定位置插入**（按 id 去重，忽略已存在；index 越界自动 clamp）；不改变播放意图；空列表自动设第一首为当前                                                                         |
| `movePlaylistSong(from, to)`           | **拖拽排序底层原语**：移动列表项位置，不改变当前播放歌曲（拖拽 UI 业务做，kit 给数据操作）                                                                                         |
| `replacePlaylist(songs, keepCurrent?)` | **整体替换**播放列表；`keepCurrent` 默认 true（当前歌曲在新列表则保留，否则回退第一首）；空列表停止并重置意图                                                                      |

### 实例控制操作（`IPlayerActions`）

通过 `usePlayerActions()`（`AudioPlayer` 内部组件自动解析 `audioId`）、`usePlayerActions(audioId)`（任意位置）或 `useAudioPlayer` 返回值获取：

| 方法                               | 说明                                                 | 类型                        |
| ---------------------------------- | ---------------------------------------------------- | --------------------------- |
| `onTogglePlay`                     | 播放 / 暂停切换（按意图态取反；空列表不响应）        | `() => void`                |
| `onPlay` / `onPause`               | 带意图态同步的播放 / 暂停封装（`onPlay` 空列表不播） | `() => void`                |
| `playNext` / `playPrev`            | 上一首 / 下一首（300ms 节流，列表越界回绕）          | `() => void`                |
| `onSwitchPlayMode`                 | 播放模式切换                                         | `() => void`                |
| `onSeek`                           | 跳到指定秒，并确保播放（经 `canPlay` 校验）          | `(seconds: number) => void` |
| `onSeekForward` / `onSeekBackward` | 当前位置快进 / 快退 `timeScale` 秒（快退钳制到 0）   | `() => void`                |
| `onVolumeChange`                   | 设置音量（0 ~ 1，同步写回 store 并持久化）           | `(volume: number) => void`  |
| `onRateChange`                     | 设置倍速                                             | `(rate: number) => void`    |
| `onToggleMute` / `mute` / `unmute` | 静音 / 取消静音 / 切换静音                           | `() => void`                |

### 事件

- **`onEvent` 的 `error` 事件**：底层加载 / 解码 / HLS 适配器错误统一通过 `onEvent({ type: "error", code, category, recoverable, message, song })` 获取——`category`（network/source/decode/aborted/unknown）供业务按类别分支，`recoverable` 标记是否可重试/换源恢复；内部会先打印 + 暂停 + 重置播放意图（可恢复错误且开启网络恢复时保持意图续播），随后触发事件。
- **语义化媒体事件**：`buffering` / `bufferingEnd` / `ready` / `seeking` / `seeked` / `rateChange` / `volumeChange` / `durationChange` 已提升为顶层事件，业务无需解析 `media` 包装（`media` 仅兜底 emptied / srcchange 等低频原始事件）。
- **`autoPlayBlocked` 事件**：播放器 `autoPlay: true` 时的自动续播（含恢复快照）被浏览器自动播放策略拦截时触发（含 `song`）——此时播放意图已回退为暂停、进度已恢复到快照位置，业务经 `onEvent` 监听即可提示用户「点击播放继续」。
- **`onTimeUpdate(time)`**：底层 `timeupdate` 映射的秒级进度回调。
- **原生媒体事件**：通过 `usePlayerPhysicalStore(selectAudioEl, audioId)` 获取真实 `audioEl` 后，在 `useEffect` 中 `addEventListener`（`play` / `pause` / `ended` / `waiting` / `canplay` / `seeked` 等），并在清理函数里 `removeEventListener`。

### 内置子组件

所有子组件都通过 `AudioPlayer.*` 挂载，可自由组合：

```tsx | pure
<AudioPlayer.ProgressBar />
<AudioPlayer.TimeDisplay split>
  <AudioPlayer.TimeDisplay.CurrentTime />
  <AudioPlayer.TimeDisplay.Duration />
</AudioPlayer.TimeDisplay>
<AudioPlayer.PrevButton />
<AudioPlayer.PlayButton />
<AudioPlayer.NextButton />
<AudioPlayer.ModeButton />
<AudioPlayer.PlayListControl />
<AudioPlayer.PlayList />
```

| 子组件                      | 说明                                                                                                                                                                                                      | Props 类型                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `ProgressBar`               | 进度条（基于共享 `ProgressSlider`，`antd-mobile` Slider）：进度订阅时间 store、缓冲订阅物理 store，拖动预览、抬起 `onSeek` 定位（由物理 `seeking` 状态解锁）                                              | `{ className?: string; style?: React.CSSProperties }`                                                      |
| `TimeDisplay`               | 时间展示复合组件：`split` 分栏 + `CurrentTime` / `Duration` 子组件；时长优先取真实 `duration`，未知时回退歌曲元数据时长                                                                                   | `React.FC<TimeDisplayProps> & { CurrentTime: React.FC<TimePartProps>; Duration: React.FC<TimePartProps> }` |
| `AlbumCover`                | 当前歌曲封面（`album.picUrl`）；`children` 作为封面覆盖层                                                                                                                                                 | `{ className?: string; children?: React.ReactNode }`                                                       |
| `SongInfo`                  | 歌名 + 歌手；无歌曲时展示默认文案                                                                                                                                                                         | `{ className?: string }`                                                                                   |
| `PlayButton`                | 播放/暂停按钮：图标由**意图态 + 就绪态**综合判定（`isPlaying && (isReady \|\| physicalPlaying)`）；列表为空时带 `no_list` 样式                                                                            | `{ className?: string }`                                                                                   |
| `PrevButton` / `NextButton` | 上一首 / 下一首（300ms 节流在 `useAudioPlayer` 内部）                                                                                                                                                     | `{ className?: string }`                                                                                   |
| `ModeButton`                | 播放模式循环切换（`single → loop → order → random`），图标与 title 来自 `PLAYMODES`；`showTips` 开启后切换模式弹出 `antd-mobile` `Toast` 提示（如「已切换为『单曲循环』」）                               | `{ className?: string; showTips?: boolean }`                                                               |
| `PlayListControl`           | 播放列表入口（`antd-mobile` `Popup` 底部弹层）：数量角标（> 99 显示 `99+`），点击弹出内置 `PlayList`；可通过 `children` 注入自定义列表内容（自动注入 `isOpen` / `closePopover`）                          | `{ className?: string; children?: React.ReactNode }`                                                       |
| `PlayList`                  | **可独立使用**的播放列表主体（支持 `audioId` prop）：常驻（`isOpen` 默认 true）或弹窗形态、自定义高度、`renderItem` 整体替换 + `renderCover` / `renderInfo` / `renderActions` 细粒度插槽、自定义头部/空态 | `PlayListProps`                                                                                            |

> 移动端未提供 `VolumeControl` / `MuteButton` / `PlaybackRateControl`（PC 专属）；音量与倍速通过 `usePlayerActions` 的 `onVolumeChange` / `onRateChange` 接入。

### 播放列表（`PlayListControl` + `PlayList`）

**`PlayListControl`**（入口 + 弹层）：

- `antd-mobile` `Popup` 底部弹层（关闭即销毁）；
- 数量角标（> 99 显示 `99+`）；不传 `children` 时默认渲染内置 `PlayList`；
- 传入 `children` 时自动遍历并向子组件**注入 `isOpen` / `closePopover`**（如 `PlayListControl.PlayList` 挂在命名空间上，可直接组合）。

`PlayListControl` Props：

| 参数        | 说明                                                     | 类型              | 默认值         |
| ----------- | -------------------------------------------------------- | ----------------- | -------------- |
| `className` | 追加到入口元素的类名                                     | `string`          | -              |
| `children`  | 自定义弹层内容；子元素会被注入 `isOpen` / `closePopover` | `React.ReactNode` | `<PlayList />` |

**`PlayList`**（列表主体，可独立使用）：

- **双形态**：常驻（侧边栏 / 页面内嵌，`isOpen` 默认 `true`）与弹窗（由 `PlayListControl` 注入 `isOpen` 控制挂载/销毁，关闭时释放 BScroll 与 `ResizeObserver`）；
- BetterScroll 滚动（挂 `scroll-bar` / `mouse-wheel` 插件）+ `ResizeObserver` 监听容器尺寸变化自动 `refresh`（滚动逻辑抽离在共享 `usePlaylistScroll` Hook 中）；
- 列表项 `memo`：当前歌曲波浪动画（`isCurrent && isVisualPlaying`——过滤缓冲期的假播放）；
- 点击当前歌曲 = 播放/暂停；点击其他歌曲 = `switchToPlaylistSong` 切歌；删除走 `removeFromPlaylist`（删除当前歌曲时 store 自动接位）；清空带二次确认走 `clearPlaylist`；
- 自动滚动到当前歌曲（`CSS.escape` 转义 id）；内容不足一屏时不滚动；
- 上述列表操作来自 `usePlayerActions(audioId)`（全局注册的控制器方法），**不直接依赖底层 store 方法**；列表数据（`playList` / `currentPlayingSongId`）与播放/缓冲状态仍按需从对应 store 订阅。

`PlayList` Props（`PlayListProps`）：

| 参数            | 说明                                                                                                                                    | 类型                                                            | 默认值     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------- |
| `isOpen`        | 控制播放列表开启 / 挂载状态：常驻场景无需传入；弹窗场景由 `PlayListControl` 注入，打开时初始化 BScroll、关闭时销毁并释放 ResizeObserver | `boolean`                                                       | `true`     |
| `audioId`       | 播放器实例 ID；在 `AudioPlayer` 内部使用时自动从 Context 获取，外部独立调用时需手动传入                                                 | `string`                                                        | -          |
| `closePopover`  | 关闭弹窗 / 列表的回调（通常由外层 Popup 注入）                                                                                          | `() => void`                                                    | `() => {}` |
| `className`     | 外层容器自定义类名                                                                                                                      | `string`                                                        | `""`       |
| `height`        | 滚动容器的固定高度；内容超出时出现 BScroll 滚动条，内容不足时按实际高度展示                                                             | `number \| string`                                              | `360`      |
| `style`         | 根节点（`.audio-playlist`）的行内样式                                                                                                   | `React.CSSProperties`                                           | `{}`       |
| `styles`        | 分区样式对象：`{ root?: CSSProperties; content?: CSSProperties }`，`root` 优先级高于 `style`；`content` 作用于滚动内容区域              | `{ root?: React.CSSProperties; content?: React.CSSProperties }` | `{}`       |
| `closable`      | 是否显示右上角关闭按钮（仅针对内置 Header，自定义 header 时不生效）                                                                     | `boolean`                                                       | `true`     |
| `showHeader`    | 是否显示整个头部区域                                                                                                                    | `boolean`                                                       | `true`     |
| `header`        | 自定义头部：传 `ReactNode` 直接替换；传函数 `(defaultHeader) => ReactNode` 在默认头部基础上包装                                         | `ReactNode \| ((defaultHeader: ReactNode) => ReactNode)`        | -          |
| `renderItem`    | 整体替换列表项（使用后所有细粒度 `renderXxx` 插槽失效）；根元素需保留 `data-song-id={item.id}` 以支持自动定位                           | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderCover`   | 自定义封面区                                                                                                                            | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderInfo`    | 自定义歌曲信息区（歌名、歌手，可追加 VIP 标签等）                                                                                       | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderActions` | 自定义右侧操作按钮区（默认：添加 / 收藏 / 下载 / 删除）                                                                                 | `(props: SongListItemProps) => ReactNode`                       | -          |
| `emptyContent`  | 自定义空状态 UI；不传时回退内置 `EmptyState`                                                                                            | `ReactNode`                                                     | -          |
| `onDiscover`    | 点击空状态「去发现」文案时的回调（替代硬编码 `<a>`，适配 SPA 路由）                                                                     | `() => void`                                                    | -          |

自定义渲染 API 的类型定义（由 `react-music-kit/mobile/AudioPlayer` 导出）：

```ts
import type { ReactNode } from 'react';
import type { SongItem } from 'react-music-kit';

/** 所有 renderXxx 插槽 / renderItem 的回参类型 */
export interface SongListItemProps {
  /** 当前歌曲数据 */
  item: SongItem;
  /** 歌曲在列表中的索引 */
  index: number;
  /** 是否为当前正在播放的歌曲 */
  isCurrent: boolean;
  /** 是否展示跳动的波形动画（通常是 isCurrent && 且真正处于播放状态时） */
  waveActive: boolean;
  /** 点击当前歌曲时的播放/暂停切换回调 */
  onTogglePlay: () => void;
  /** 点击非当前歌曲时，切换并播放该歌曲的回调 */
  switchToPlaylistSong: (item: SongItem) => void;
  /** 从播放列表移除该歌曲的回调 */
  removeFromPlaylist: (id: SongItem['id']) => void;
}

export interface PlayListProps {
  isOpen?: boolean;
  audioId?: string;
  closePopover?: () => void;
  className?: string;
  height?: number | string;
  style?: React.CSSProperties;
  styles?: {
    root?: React.CSSProperties;
    content?: React.CSSProperties;
  };
  closable?: boolean;
  showHeader?: boolean;
  header?: ReactNode | ((defaultHeader: ReactNode) => ReactNode);
  renderItem?: (props: SongListItemProps) => ReactNode;
  renderCover?: (props: SongListItemProps) => ReactNode;
  renderInfo?: (props: SongListItemProps) => ReactNode;
  renderActions?: (props: SongListItemProps) => ReactNode;
  emptyContent?: ReactNode;
  onDiscover?: () => void;
}
```

> 移动端 `PlayList` 未提供 `renderIndex` / `renderDuration` 插槽（PC 专属）：序号 / 波浪区与右侧时长区由内置实现渲染，如需完全控制请使用 `renderItem`。

### 配套 Hooks

由 `react-music-kit/hooks` 导出（内部实现位于 `src/hooks/player/`），选择器从 `react-music-kit/selectors` 导入。实例解析优先级：**显式传入的 `audioId` → `AudioPlayerContext` 中的 `audioId` → `"__default__"`**。

| Hook                     | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usePlayerStore`         | 订阅播放器 store **状态**（意图态 + 音量），类型为 `PlayerState`——**不含任何 action**（类型层面不混淆）。物理态已拆分，见下一行；操作统一走 `usePlayerActions`                                                                                                                                                                                                                                                                                                            |
| `usePlayerPhysicalStore` | 订阅物理态（`playing` / `duration` / `isReady` / `audioEl` / `buffering` / `buffered` / `isLive` / `seeking` / `muted` / `preservesPitch` / `playbackRate` / `ended`）：非持久化 store，高频更新零落盘开销                                                                                                                                                                                                                                                                |
| `usePlaybackTimeStore`   | 订阅高精度时间 store：`usePlaybackTimeStore(selector, audioId?)`，常配合 `selectPlaybackTimeMs` / `selectPlaybackTimeSeconds`                                                                                                                                                                                                                                                                                                                                             |
| `usePlayerActions`       | 获取注册在控制器里的**全部命令操作**（`onTogglePlay` / `onPlay` / `onPause` / `playNext` / `playPrev` / `onSeek` 系列 / `onSwitchPlayMode` / `onVolumeChange` / `onRateChange` / `onToggleMute` / `mute` / `unmute` + 8 个列表操作；**不暴露底层 `play`/`pause`/`toggle`**，**也不含快照读写**——`getSnapshot` / `restoreSnapshot` 走 `onReady` 或 `useAudioPlayer` 返回值）；兜底为**调用时实时解析**：调用时已注册则委托真实方法（挂载窗口安全），真未注册才警告 + no-op |

> 开发环境防呆：为**尚未挂载播放器**的 `audioId` 订阅状态时（通常意味着 `audioId` 拼写不一致），会在控制台输出警告。

```tsx | pure
import {
  usePlayerStore,
  usePlayerPhysicalStore,
  usePlaybackTimeStore,
  usePlayerActions,
} from 'react-music-kit/hooks';
import {
  selectCurrentSong,
  selectPlayList,
  selectPlaying,
  selectPlaybackTimeSeconds,
} from 'react-music-kit/selectors';

// 在 React 组件内使用：
const playing = usePlayerPhysicalStore(selectPlaying);
const playList = usePlayerStore(selectPlayList);
const currentSong = usePlayerStore(selectCurrentSong);
const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
const actions = usePlayerActions();
```

### 核心机制

#### 1. 多实例隔离（`audioId` 即命名空间）

与 PC 端完全一致：`audioId` 是**自由格式的命名空间**，按业务维度自由组装（如 `user:${userId}:main` 按账号隔离、`page:home:mini` 页面内多实例）——不同值完全隔离，持久化 key 为 `player-store_${audioId}`（账号数据天然互不覆盖）；PC 与移动端共用同一套 store 体系（见 [store 文档](../../../store/README.md)）。

#### 2. 默认预设布局（index.tsx）

`type` 决定预设（`children || renderPreset(type)`）：

- **`default`**（默认）完整控制条：

```
┌────────────────────────────────────┐
│ ProgressBar                        │
│ TimeDisplay（split 分栏：当前/总长）│
├────────────────────────────────────┤
│ Mode │  Prev  Play  Next  │ PlayList│
└────────────────────────────────────┘
  SafeArea（底部安全区适配）
```

- **`mini`** 迷你条（封面 + 歌名歌手 + 播放按钮 + 列表入口 + `antd-mobile` ProgressBar 细进度条 + SafeArea）：

```
┌───────────────────────────────────┐
│ [封面] 歌名 - 歌手        ▶  [列表] │
│ ──────────── 细进度条 ──────────── │
└───────────────────────────────────┘
  SafeArea（底部安全区适配）
```

- **`none`**：仅渲染 `children`。

#### 3. 状态来源

- 子组件不接收播放状态 props，而是按 `audioId` 直接订阅 store（与 PC 端共用同一套 `usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` / `usePlayerActions`）；
- 配套 Hooks 与 `PlayList` 支持显式 `audioId`，可在组件树任意位置使用；其余内置子组件依赖 `AudioPlayerContext`，需放在 `<AudioPlayer>` 内（或使用配套 Hooks 自行渲染）。

### 使用场景

1. **移动端完整播放器**：一行接入，适合 H5 底部播放条 / 移动端播放页。
2. **空列表 + 运行时填充**：不传 `defaultPlayList`，用 `addSongsAndPlay` / `addToPlaylist` 等操作按需填充列表（用户搜索选歌、外部数据源推送等场景）。
3. **品牌化自定义 UI**：子组件自由组合，或用配套 Hooks 自行渲染。
4. **多播放器共存**：如主播放器 + 迷你播放器，使用不同 `audioId` 隔离（PC 与移动端实例互通）。
5. **全局控制**：在任意组件用 `usePlayerActions("audioId")` 控制指定实例，无需依赖组件树。
6. **歌词 / 频谱联动**：把 `usePlayerPhysicalStore((s) => s.audioEl)` 交给 [AudioVisualizer](../../../shared/components/AudioVisualizer/README.md)，或把 `usePlaybackTimeStore` 的时间传给 [Lrc](../../../shared/components/Lrc/README.md) / [Yrc](../../../shared/components/Yrc/README.md) / [KaraokeLyric](../../../shared/components/KaraokeLyric/README.md)。
7. **进度记忆 / 恢复上次播放**：经 `onReady` 拿 `getSnapshot` / `restoreSnapshot`，卸载保存、挂载恢复（持久化在业务）。

### 注意事项

- **依赖 `antd-mobile`**：移动端组件 UI 基于 `antd-mobile`（peerDependency），使用 `react-music-kit/mobile` 前请安装。
- **`service` 必填**：未提供时无法取到播放地址，`useAudioPlayer` 会暂停并停止播放意图。
- **内置子组件的 `audioId` 依赖 `AudioPlayerContext`**：`PlayList` 支持 `audioId` prop，可在 `AudioPlayer` 外独立使用；其余内置子组件需放在 `<AudioPlayer>` 内使用，或在业务组件中用 `usePlayerStore(selector, audioId)` 等 hooks 显式传 `audioId` 自行渲染。
- **多实例同 id 冲突**：同一 `audioId` 只应挂载一个 `AudioPlayer`（控制器后注册会覆盖先前注册）。
- **持久化**：player store 只持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key 为 `player-store_${audioId}`），物理态与时间 store 不落盘；同一 `audioId` 下次挂载会恢复上次的列表与音量。
- **操作兜底**：`usePlayerActions` 在控制器未注册时返回兜底 Proxy，所有方法调用不报错但也不生效（适合 SSR / 播放器未挂载阶段）。
- **空列表时播放控制空转**：不传 `defaultPlayList` 且未添加歌曲时，播放/切歌等操作不会生效（意图层有防御）；先通过 `addSongsAndPlay` / `addToPlaylist` 填充列表。
- **频谱 / 淡入淡出需自行开启 CORS**：`AudioPlayer` 不强制 `crossOrigin`；需要频谱分析或淡入淡出（`behaviors.fade.enabled`）时传入 `crossOrigin="anonymous"` 并确保资源服务器返回 CORS 头。淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级**（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。
- **移动端无音量 / 倍速子组件**：`VolumeControl` / `MuteButton` / `PlaybackRateControl` 为 PC 专属；移动端用配套 Hooks（`usePlayerActions().onVolumeChange / onRateChange / onToggleMute`）自行接入（封面 `AlbumCover`、歌曲信息 `SongInfo` 移动端已提供）。
- **切歌期间进度短暂归零**：换源瞬间 `duration` / 进度 / 缓冲百分比会重置，UI 需容忍过渡（可结合 `isReady` / `buffering` 展示加载态）。
- **SSR 安全**：音频元素在 `useEffect` 中创建，store 持久化对 `window` 做了守卫，服务端渲染输出静态 UI。
