---
title: AudioPlayer 播放器
order: 2
nav:
  title: PC
  order: 1
group:
  title: 播放器
  order: 1
mobile: false
---

# AudioPlayer 播放器

## 何时使用

`AudioPlayer` 是**业务层完整播放器组件**，内部基于 [`useAudioPlayer`](../../hooks/useAudioPlayer/README.md) + [Zustand store](../../store/README.md) 编排，顶部提供一套可直接使用的播放器 UI 与配套 Hooks。

- **开箱即用**：不传 `children` 时渲染完整控制栏（封面 + 歌曲信息 + 时间 + 进度 + 上一首/播放/下一首 + 模式 + 列表 + 倍速 + 音量），只需传入 `service`（播放地址服务）
- **空列表启动**：`defaultPlayList` 可选——不传时列表为空，运行时通过 `addSongsAndPlay` / `addToPlaylist` 等列表操作填充后，播放列表自然有值
- **自由组装**：传入 `children` 即完全自定义；所有子组件挂在 `AudioPlayer.*` 命名空间上，可单独取用
- **多实例隔离**：通过 `audioId` 隔离播放器 store / 物理 store / 时间 store / 控制器，多个播放器可共存
- **配套 Hooks**：从 `react-music-kit/hooks` 导出 `usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` / `usePlayerActions`，业务组件可按需订阅状态、获取全局操作；选择器从 `react-music-kit/selectors` 导入
- **播放列表**：[PlayListControl](parts/PlayListControl/index.tsx)（列表入口 + Ant Design Popover 弹层）与独立 [PlayList](parts/PlayList/index.tsx)（BetterScroll 列表主体，支持常驻/弹窗两种形态、`renderItem` / 细粒度插槽定制，切歌 / 删除 / 清空 / 自动滚动）
- **与 [Audio](../Audio/README.md) 的分工**：`Audio` 是单个音源的通用 UI；`AudioPlayer` 管播放列表、播放模式、取播放地址、全局控制等业务逻辑

## 代码演示

### 基础用法（默认预设）

<code src="./demo/basic.tsx"></code>

### 音量淡入淡出

<code src="./demo/fadeIn-fadeOut.tsx"></code>

### 空列表启动：不传 `defaultPlayList`

**不传 `defaultPlayList` 时，初始播放列表为空**。此时可以直接用 `usePlayerActions()` 拿到的 `addSongsAndPlay` / `addToPlaylist` 添加歌曲——操作完成后播放列表自然有值：

- `addSongsAndPlay(songs)`：**播放全部**——合并进播放列表 + 当前播放目标设为传入列表的第 1 首 + 意图置为播放（点完就开始放）；
- `addToPlaylist(songs)`：**仅追加歌曲，不改变播放意图**——适合「添加到播放列表」场景（按 id 去重，全部重复时不更新引用）；列表无有效当前歌曲时会自动选中列表第一首用于预加载。

<code src="./demo/empty-list.tsx"></code>

> 说明：
>
> - 初始 `playList` 为空时，播放控制（上一首/下一首/播放暂停）不响应或空转是正常现象——先通过 `addSongsAndPlay` 或 `addToPlaylist` 添加歌曲；
> - 添加歌曲后，`usePlayerStore(selectCurrentSong)` / `selectPlayList` 等订阅会自动更新，无需手动刷新；
> - 若希望列表为空时展示占位 UI，可结合 `playList.length === 0` 自行渲染空态（内置 [PlayList](parts/PlayList/index.tsx) 弹层已带空态插图）。

### 自定义布局（`children`）

传入 `children` 即完全自定义（不再有 `type` prop；`children || 默认预设`）：

<code src="./demo/custom-layout.tsx"></code>

### 跨组件全局控制指定实例

<code src="./demo/global-control.tsx"></code>

### 自定义播放列表项（`PlayList`）

<code src="./demo/custom-playlist.tsx"></code>

> 使用 `renderItem` 时，列表项根元素需添加 `data-song-id={item.id}`，否则切歌自动定位不会生效。

### 全能力示例（主题 / EQ / 可视化 / 歌词 / 历史 / 淡入淡出）

一个 demo 覆盖全部 behaviors 与配套能力：暗色主题切换（data-theme）、EQ 预设、七种频谱形态、三种歌词组件 + manualScroll 手动滚动、播放历史（played 入库 + 最近播放）、淡入淡出开关与曲线切换：

<code src="./demo/behaviors.tsx"></code>

### 队列操作（拖拽排序 / 插入 / 替换 / 打乱）

`movePlaylistSong`（拖拽排序底层原语）、`insertToPlaylist`、`replacePlaylist` 通过 `usePlayerActions(audioId)` 调用（与 store action 同源）；随机队列展示用 `selectShuffleOrder` selector 订阅；拖拽 UI 业务实现，kit 只给数据操作——此处用「上移 / 下移」按钮简化演示：

<code src="./demo/queue-ops.tsx"></code>

### 快照：进度记忆 / 恢复上次播放

`getSnapshot` / `restoreSnapshot` 经 **`onReady`** 获取（与挂载生命周期对齐，业务可长期持有）：卸载/暂停/切歌时保存、`onReady` 中恢复上次播放（**恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播**，与「seek 即播放」对齐；`autoPlay: true` 尝试续播、false（默认）只更新 UI；续播被浏览器策略拦截时触发 `autoPlayBlocked` 业务事件，经 `onEvent` 监听即可提示「点击播放继续」）；持久化（存储 key、介质、保存时机、账号隔离）全在业务侧：

<code src="./demo/snapshot.tsx"></code>

### 结合 Hooks 自定义 UI 与事件

在 `AudioPlayer` 的 `children` 中通过 `usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` 订阅状态、`usePlayerActions` 获取操作；错误通过 `onEvent` 的 `error` 事件、进度通过 `onTimeUpdate`，原生媒体事件通过 `audioEl` 监听：

<code src="./demo/custom-hooks-events.tsx"></code>

### 结合歌词组件（`Lrc` / `Yrc` / `KaraokeLyric`）

`AudioPlayer` 的 rAF 高精度时间写入 time store，订阅 `selectPlaybackTimeMs` 后传给歌词组件即可联动：

<code src="./demo/lyrics.tsx"></code>

### 结合频谱可视化（`AudioVisualizer`）

通过 `usePlayerPhysicalStore(selectAudioEl)` 取真实 `audio` 元素，并给 `AudioPlayer` 传 `crossOrigin="anonymous"`（同时资源服务器需返回 CORS 头）：

<code src="./demo/visualizer.tsx"></code>

### 自定义播放列表项（细粒度插槽）

`PlayList` 支持 `renderItem` 整体替换，也支持 `renderIndex` / `renderCover` / `renderInfo` / `renderDuration` / `renderActions` 细粒度插槽、`header` 与空态定制；插槽回参类型为 `SongListItemProps`：

<code src="./demo/playlist-slots.tsx"></code>

## API

### Props（`AudioPlayerProps`）

`AudioPlayerProps` 继承 [`IPlayerProps`](../../types/player/player-config.ts)，并追加 UI 配置：

| 参数                | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 类型                                                                                                                                                                 | 默认值          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `service`           | 播放地址服务；第二参数 `options.signal` 用于切歌 / 卸载时取消请求（写法见 [useAudioPlayer 文档](../../hooks/useAudioPlayer/README.md#service-与-abortsignal取链服务写法)）；返回 `null`/`undefined` 视为无地址（暂停并停止播放意图）                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `(song: SongItem, options?: { signal?: AbortSignal }) => Promise<string \| null \| undefined>`                                                                       | **必填**        |
| `audioId`           | 播放器实例 ID：隔离 player store / physical store / time store / 控制器，也是持久化 key(`player-store_${audioId}`) 的一部分                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `string`                                                                                                                                                             | `"__default__"` |
| `defaultPlayList`   | 初始播放列表（合并进已有列表；无有效当前歌曲时自动选中第一首用于预加载，不改变播放意图）。**可不传**——不传时列表为空，运行时通过 `addSongsAndPlay` / `addToPlaylist` 填充                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `SongItem[]`                                                                                                                                                         | `[]`            |
| `className`         | 追加到根容器 `.audio-player-root` 的类名                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `string`                                                                                                                                                             | -               |
| `style`             | 根容器内联样式                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `React.CSSProperties`                                                                                                                                                | -               |
| `children`          | 传入即完全自定义布局（可组合内置子组件或自定义组件）；不传则渲染默认控制栏                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `React.ReactNode`                                                                                                                                                    | -               |
| `behaviors`         | 业务行为开关（与底层媒体配置解耦，按能力分组）：`fade`（淡入淡出）/ `interruption`（系统音频打断）/ `mediaSession`（锁屏 / 媒体键）/ `preloadNext`（下一首预加载；`enabled: false` 只关主动预取、缓存保留，`cacheTtlMs <= 0` 才彻底禁用缓存复用）/ `network`（网络恢复与取链重试）/ `wakeLock`（屏幕唤醒锁）                                                                                                                                                                                                                                                                                                                                                                                       | `IPlayerBehaviors`                                                                                                                                                   | `{}`            |
| `timeScale`         | 快进/快退间隔（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `number`                                                                                                                                                             | `15`            |
| `h5`                | 透传底层：`<audio>` 标签模式                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `boolean`                                                                                                                                                            | `false`         |
| `crossOrigin`       | 透传底层：跨域模式（需要频谱分析时传 `anonymous`，且资源服务器需返回 CORS 头）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `"" \| "anonymous" \| "use-credentials"`                                                                                                                             | -               |
| `autoPlay`          | 透传底层：首次挂载自动播放（受浏览器策略限制）。**同时决定 `restoreSnapshot` 是否续播**：true 尝试续播到快照位置（被浏览器拦截触发 `autoPlayBlocked` 事件），false（默认）只更新 UI 状态不续播                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `boolean`                                                                                                                                                            | `false`         |
| `loop`              | **被内部接管**：恒等于 `playMode === "single"`，传入不生效                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `boolean`                                                                                                                                                            | `false`         |
| `preload`           | 透传底层：预加载策略                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `"none" \| "metadata" \| "auto"`                                                                                                                                     | `"auto"`        |
| `volume`            | **被内部接管**：音量以 store 中持久化的用户音量为准（初始默认 `0.3`），传入不生效                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `number`                                                                                                                                                             | -               |
| `muted`             | 透传底层：初始静音                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `boolean`                                                                                                                                                            | `false`         |
| `playbackRate`      | 透传底层：初始倍速（0.25 ~ 4）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `number`                                                                                                                                                             | `1`             |
| `preservesPitch`    | 透传底层：变速是否保持音调                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `boolean`                                                                                                                                                            | `true`          |
| `sourceType`        | 透传底层：源类型策略；`auto` 会按 `.m3u8` 自动选择 HLS 适配器                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `"auto" \| "native" \| "hls"`                                                                                                                                        | `"auto"`        |
| `sourceAdapter`     | 透传底层：自定义源适配器（优先于 `sourceType`）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `SourceAdapter`                                                                                                                                                      | -               |
| `liveEdgeThreshold` | 透传底层：距直播边缘多少秒内视为 `isAtLiveEdge`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `number`                                                                                                                                                             | `5`             |
| `onEvent`           | 统一播放生命周期事件：`play` / `pause` / `ended` / `error` / `seek` / `songChange` / `modeChange` / `media`（底层离散媒体事件统一包装为 `media`，不单独暴露 `onMediaEvent`）（快捷回调 `onPlay` / `onPause` / `onEnded` / `onSeek` / `onSongChange` / `onModeChange` 同样会触发）                                                                                                                                                                                                                                                                                                                                                                                                                  | `(event: PlayerEvent) => void`                                                                                                                                       | -               |
| `onReady`           | 快照操作就绪回调（挂载后触发，audioId 变化重新触发）：转发 `{ audioId, getSnapshot, restoreSnapshot }`——**快照读写的组件场景入口**（命令操作走 `usePlayerActions`，快照走 `onReady`）；业务可长期持有收到的函数，持久化（存储/保存时机/账号隔离）自行实现。⚠️ `restoreSnapshot` 恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播（`autoPlay: true` 尝试续播、false 默认只更新 UI）；快照含 `duration` 兜底（网络差时预写入 physical store，进度条/时间展示立即可用）；续播被浏览器自动播放策略拦截（无手势可能被拦截、表现"不出声"——非 bug）时：意图自动回退为暂停（UI 如实显示未播放）、进度仍恢复，并触发 `autoPlayBlocked` 业务事件（经 `onEvent` 监听，restoreSnapshot 无额外回调） | `(ctx: { audioId: string; getSnapshot: () => PlayerSnapshot; restoreSnapshot: (snapshot: Partial<PlayerSnapshot>, opts?: RestoreSnapshotOptions) => void }) => void` | -               |
| `onLoadError`       | 取链最终失败回调（重试耗尽后触发）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `(song: SongItem, error: unknown, attempts: number) => void`                                                                                                         | -               |
| `onTimeUpdate`      | 透传底层：播放进度回调（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `(time: number) => void`                                                                                                                                             | -               |

> `volume` / `loop` 会被内部逻辑接管：音量以 store 为准，`loop` 恒等于 `playMode === "single"`，传入不生效（详见 [useAudioPlayer 文档](../../hooks/useAudioPlayer/README.md#注意事项)）。

### 类型定义

```ts
import type {
  IPlayerProps,
  PlayListProps,
  SongListItemProps,
} from 'react-music-kit';
// PlayListProps / SongListItemProps 也可从子路径导入：
// import type { PlayListProps, SongListItemProps } from 'react-music-kit/pc/AudioPlayer';

export interface AudioPlayerProps extends IPlayerProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export interface AudioPlayerComponent extends React.FC<AudioPlayerProps> {
  AlbumCover: typeof AlbumCover;
  PlayButton: typeof PlayButton;
  PrevButton: typeof PrevButton;
  NextButton: typeof NextButton;
  ProgressBar: typeof ProgressBar;
  VolumeControl: typeof VolumeControl;
  ModeButton: typeof ModeButton;
  MuteButton: typeof MuteButton;
  PlayListControl: typeof PlayListControl;
  PlayList: typeof PlayList;
  PlaybackRateControl: typeof PlaybackRateControl;
  TimeDisplay: typeof TimeDisplay;
  SongInfo: typeof SongInfo;
}
```

> `PlayListProps` / `SongListItemProps` 类型由 `react-music-kit/AudioPlayer` 子路径导出（根入口只导出组件与核心类型）。

### 播放列表操作速览（`IPlaylistActions`）

10 个列表操作的类型统一来自 [`src/types/player/player-state.ts`](../../types/player/player-state.ts) 的 `IPlaylistActions`，可通过 `usePlayerActions()` / `useAudioPlayer` 返回值 / 全局 `usePlayerActions(audioId)` 调用（与 store action 是同一批函数，**无需直接依赖底层 store 方法**）：

| 方法                                   | 语义                                                                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addSongsAndPlay(songs)`               | **播放全部**：合并进播放列表（按 id 去重）+ 当前播放目标设为传入列表的第 1 首 + 意图置为播放。适合「播放全部」按钮、空列表首次填充即播                                             |
| `addToPlaylist(songs)`                 | **仅追加歌曲，不改变播放意图**；**无有效当前歌曲时自动选中列表第一首**（用于底层预加载，用户点播放时立刻响应）。适合「添加到播放列表」、首次初始化列表场景（全部重复时不更新引用） |
| `switchToPlaylistSong(song)`           | 播放单曲：不在列表则加入，切换目标 ID，意图置为播放。不发起请求/不动 DOM，`useAudioPlayer` 对账后自动接管加载与播放                                                                |
| `removeFromPlaylist(id)`               | 移除单曲；移除的是当前歌曲时**自动接位**（切到原下一首；列表空则停止并重置意图）                                                                                                   |
| `clearPlaylist()`                      | 清空列表 + 清空当前歌曲 + 播放意图置为 false                                                                                                                                       |     | `insertToPlaylist(songs, index)` | **指定位置插入**（按 id 去重，忽略已存在；index 越界自动 clamp）；不改变播放意图；空列表自动设第一首为当前 |
| `movePlaylistSong(from, to)`           | **拖拽排序底层原语**：移动列表项位置，不改变当前播放歌曲（拖拽 UI 业务做，kit 给数据操作）                                                                                         |
| `replacePlaylist(songs, keepCurrent?)` | **整体替换**播放列表；`keepCurrent` 默认 true（当前歌曲在新列表则保留，否则回退第一首）；空列表停止并重置意图                                                                      |

> 随机队列的**展示**用 `selectShuffleOrder` selector 响应式订阅（`react-music-kit/selectors` 导出，配合 `selectPlayMode` 判断是否随机模式）；动作与读取分层：**actions 管写、selectors 管读**。

> 空列表启动的完整用法见上「空列表启动：不传 `defaultPlayList`」示例。

### 实例控制操作（`IPlayerActions`）

通过 `usePlayerActions()`（`AudioPlayer` 内部组件自动解析 `audioId`）、`usePlayerActions(audioId)`（任意位置）或 `useAudioPlayer` 返回值获取：

| 方法                               | 说明                                                 | 类型                        |
| ---------------------------------- | ---------------------------------------------------- | --------------------------- |
| `onTogglePlay`                     | 播放 / 暂停切换（按意图态取反；空列表不响应）        | `() => void`                |
| `onPlay` / `onPause`               | 带意图态同步的播放 / 暂停封装（`onPlay` 空列表不播） | `() => void`                |
| `playNext` / `playPrev`            | 上一首 / 下一首（300ms 节流，列表越界回绕）          | `() => void`                |
| `onSwitchPlayMode`                 | 播放模式切换                                         | `() => void`                |
| `onSeek`                           | 跳到指定秒，并确保播放（经 `canPlay` 校验）          | `(seconds: number) => void` |
| `onSeekForward` / `onSeekBackward` | 相对当前位置 ± `timeScale` 秒                        | `() => void`                |
| `onVolumeChange`                   | 设置音量（0 ~ 1，同步写回 store 并持久化）           | `(volume: number) => void`  |
| `onRateChange`                     | 设置倍速                                             | `(rate: number) => void`    |
| `onToggleMute` / `mute` / `unmute` | 静音 / 取消静音 / 切换静音                           | `() => void`                |
| `onToggleMute` / `mute` / `unmute` | 静音 / 取消静音 / 切换静音                           | `() => void`                |

> **快照读写（`getSnapshot` / `restoreSnapshot`）不在 `usePlayerActions` 中**——它们属于生命周期能力，通过 `<AudioPlayer onReady>`（组件场景，推荐）或 `useAudioPlayer` 返回值（自定义播放器场景）获取；`AudioPlayer` 本身不内置任何快照持久化逻辑（存储 key、介质、保存时机、账号隔离均由业务负责），完整示例见「快照：进度记忆 / 恢复上次播放」章节。

### 事件

- **`onEvent` 的 `error` 事件**：底层加载 / 解码 / HLS 适配器错误统一通过 `onEvent({ type: "error", code, category, recoverable, message, song })` 获取——`category`（network/source/decode/aborted/unknown）供业务按类别分支，`recoverable` 标记是否可重试/换源恢复；内部会先打印 + 暂停 + 重置播放意图（可恢复错误且开启网络恢复时保持意图续播），随后触发事件。
- **语义化媒体事件**：`buffering` / `bufferingEnd` / `ready` / `seeking` / `seeked` / `rateChange` / `volumeChange` / `durationChange` 已提升为顶层事件，业务无需解析 `media` 包装（`media` 仅兜底 emptied / srcchange 等低频原始事件）。
- **`autoPlayBlocked` 事件**：播放器 `autoPlay: true` 时的自动续播（含恢复快照）被浏览器自动播放策略拦截时触发（含 `song`，检测在 useMedia 底层）——此时播放意图已回退为暂停、进度已恢复到快照位置，业务经 `onEvent` 监听即可提示用户「点击播放继续」（`restoreSnapshot` 本身无额外回调）。
- **`onTimeUpdate(time)`**：底层 `timeupdate` 映射的秒级进度回调。
- **原生媒体事件**：通过 `usePlayerPhysicalStore(selectAudioEl, audioId)` 或 `usePlayerPhysicalStore((s) => s.audioEl, audioId)` 获取真实 `audioEl` 后，在 `useEffect` 中 `addEventListener`（`play` / `pause` / `ended` / `waiting` / `canplay` / `seeked` 等），并在清理函数里 `removeEventListener`；完整示例见上「结合 Hooks 自定义 UI 与事件」。

### 内置子组件

所有子组件都通过 `AudioPlayer.*` 挂载，可自由组合：

```tsx | pure
<AudioPlayer.AlbumCover />
<AudioPlayer.SongInfo />
<AudioPlayer.TimeDisplay />
<AudioPlayer.ProgressBar />
<AudioPlayer.PrevButton />
<AudioPlayer.PlayButton />
<AudioPlayer.NextButton />
<AudioPlayer.ModeButton />
<AudioPlayer.PlayListControl />
<AudioPlayer.PlayList />
<AudioPlayer.PlaybackRateControl />
<AudioPlayer.VolumeControl />
<AudioPlayer.MuteButton />
```

| 子组件                      | 说明                                                                                                                                                                                                                       | Props 类型                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `AlbumCover`                | 当前歌曲封面（`album.picUrl`，缺省用 `EMPTY_COVER`）；**内置加载态**（有歌且未就绪 / 缓冲中时自动显示 `Loading`，并过滤拖拽（`seeking`）时的 `buffering` 防封面闪动）；`children` 作为加载完成后的封面覆盖层（如频谱动画） | `{ className?: string; children?: React.ReactNode }`               |
| `SongInfo`                  | 歌名 + 歌手；无歌曲时展示默认文案「音乐-陪着我·不要停」                                                                                                                                                                    | `{ className?: string }`                                           |
| `TimeDisplay`               | 当前时间 / 总时长（`formatSeconds`）；时长优先取音频真实 `duration`，未知时回退歌曲元数据时长（`song.duration` 毫秒 ÷ 1000）                                                                                               | `{ className?: string }`                                           |
| `ProgressBar`               | 进度条（顶层 `Slider` + 底层 `Progress` **缓冲条**）：进度订阅时间 store 秒值、缓冲订阅物理 store 的 `selectBufferedPercent`，拖动时展示预览、抬起 `onSeek` 定位（解锁由物理 `seeking` 状态驱动，防闪动）                  | `{ className?: string; style?: React.CSSProperties }`              |
| `PlayButton`                | 播放/暂停按钮：图标由**意图态 + 就绪态**综合判定（`isPlaying && (isReady \|\| physicalPlaying)`）——切歌瞬间（`isReady` 变 false）图标自动回落为「播放」；列表为空时带 `no_list` 样式                                       | `{ className?: string }`                                           |
| `PrevButton` / `NextButton` | 上一首 / 下一首（300ms 节流在 `useAudioPlayer` 内部）                                                                                                                                                                      | `{ className?: string }`                                           |
| `ModeButton`                | 播放模式循环切换（`single → loop → order → random`），图标与 title 来自 `PLAYMODES`                                                                                                                                        | `{ className?: string }`                                           |
| `PlayListControl`           | 播放列表入口（Ant Design `Popover` 弹层）：数量角标（> 99 显示 `99+`），点击弹出内置 `PlayList`；可通过 `children` 注入自定义列表内容（自动注入 `isOpen` / `closePopover`）                                                | `{ className?: string; children?: React.ReactNode }`               |
| `PlayList`                  | **可独立使用**的播放列表主体（支持 `audioId` prop）：常驻（`isOpen` 默认 true）或弹窗形态、自定义高度、`renderItem` 整体替换 + 5 个细粒度插槽、自定义头部/空态（见下）                                                     | `PlayListProps`                                                    |
| `PlaybackRateControl`       | 倍速下拉：内置 0.5× / 0.75× / 1× / 1.25× / 1.5× / 2×，支持 `options` 自定义倍速列表；列表为空时 `no_list` / `disabled` 禁用样式                                                                                            | `{ className?: string; options?: PlaybackRateOption[] }`           |
| `VolumeControl`             | 音量滑块 + 静音按钮：拖动期间只更新内部状态，抬起才写回 store；`orientation: "vertical"` 时滑块收纳进 Popover（hover 弹出）                                                                                                | `{ className?: string; orientation?: 'horizontal' \| 'vertical' }` |
| `MuteButton`                | 静音切换：调用 `onToggleMute`（底层 `toggleMute` 切换元素静音）；图标按 `muted \| volume <= 0` 判定静音态                                                                                                                  | `{ className?: string }`                                           |

### 播放列表（`PlayListControl` + `PlayList`）

**`PlayListControl`**（入口 + 弹层）：

- Ant Design `Popover` 弹层（`trigger="click"`、`placement="topRight"`、`destroyOnHidden` 关闭即销毁）；
- 数量角标（> 99 显示 `99+`）；不传 `children` 时默认渲染内置 `PlayList`；
- 传入 `children` 时自动遍历并向子组件**注入 `isOpen` / `closePopover`**（如 `PlayListControl.PlayList` 挂在命名空间上，可直接组合）。

`PlayListControl` Props：

| 参数        | 说明                                                     | 类型              | 默认值         |
| ----------- | -------------------------------------------------------- | ----------------- | -------------- |
| `className` | 追加到入口元素 `.audio-play_list_control` 的类名         | `string`          | -              |
| `children`  | 自定义弹层内容；子元素会被注入 `isOpen` / `closePopover` | `React.ReactNode` | `<PlayList />` |

**`PlayList`**（列表主体，可独立使用）：

- **双形态**：常驻（侧边栏 / 页面内嵌，`isOpen` 默认 `true`）与弹窗（由 `PlayListControl` 注入 `isOpen` 控制挂载/销毁，关闭时释放 BScroll 与 `ResizeObserver`）；
- BetterScroll 滚动（挂 `scroll-bar` / `mouse-wheel` 插件）+ `ResizeObserver` 监听容器尺寸变化自动 `refresh`；
- 列表项 `memo`：当前歌曲波浪动画（`isCurrent && isVisualPlaying`——过滤缓冲期的假播放）；
- 点击当前歌曲 = 播放/暂停；点击其他歌曲 = `switchToPlaylistSong` 切歌；删除走 `removeFromPlaylist`（删除当前歌曲时 store 自动接位）；清空带二次确认走 `clearPlaylist`；
- 自动滚动到当前歌曲（`CSS.escape` 转义 id）；内容不足一屏时不滚动；
- 上述列表操作来自 `usePlayerActions(audioId)`（全局注册的控制器方法），**不直接依赖底层 store 方法**；列表数据（`playList` / `currentPlayingSongId`）与播放/缓冲状态仍按需从对应 store 订阅。

`PlayList` Props（`PlayListProps`）：

| 参数             | 说明                                                                                                                                    | 类型                                                            | 默认值     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------- |
| `isOpen`         | 控制播放列表开启 / 挂载状态：常驻场景无需传入；弹窗场景由 `PlayListControl` 注入，打开时初始化 BScroll、关闭时销毁并释放 ResizeObserver | `boolean`                                                       | `true`     |
| `audioId`        | 播放器实例 ID；在 `AudioPlayer` 内部使用时自动从 Context 获取，外部独立调用时需手动传入                                                 | `string`                                                        | -          |
| `closePopover`   | 关闭弹窗 / 列表的回调（通常由外层 Popover 注入）                                                                                        | `() => void`                                                    | `() => {}` |
| `className`      | 外层容器自定义类名                                                                                                                      | `string`                                                        | `""`       |
| `height`         | 滚动容器的固定高度；内容超出时出现 BScroll 滚动条，内容不足时按实际高度展示                                                             | `number \| string`                                              | `360`      |
| `style`          | 根节点（`.audio-playlist`）的行内样式                                                                                                   | `React.CSSProperties`                                           | `{}`       |
| `styles`         | 分区样式对象：`{ root?: CSSProperties; content?: CSSProperties }`，`root` 优先级高于 `style`；`content` 作用于滚动内容区域              | `{ root?: React.CSSProperties; content?: React.CSSProperties }` | `{}`       |
| `closable`       | 是否显示右上角关闭按钮（仅针对内置 Header，自定义 header 时不生效）                                                                     | `boolean`                                                       | `true`     |
| `showHeader`     | 是否显示整个头部区域                                                                                                                    | `boolean`                                                       | `true`     |
| `header`         | 自定义头部：传 `ReactNode` 直接替换；传函数 `(defaultHeader) => ReactNode` 在默认头部基础上包装                                         | `ReactNode \| ((defaultHeader: ReactNode) => ReactNode)`        | -          |
| `renderItem`     | 整体替换列表项（使用后所有细粒度 `renderXxx` 插槽失效）；根元素需保留 `data-song-id={item.id}` 以支持自动定位                           | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderIndex`    | 自定义左侧状态区（序号 / 波浪动画 / 播放图标）                                                                                          | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderCover`    | 自定义封面区                                                                                                                            | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderInfo`     | 自定义歌曲信息区（歌名、歌手，可追加 VIP 标签等）                                                                                       | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderDuration` | 自定义右侧时长区                                                                                                                        | `(props: SongListItemProps) => ReactNode`                       | -          |
| `renderActions`  | 自定义右侧操作按钮区（默认：添加 / 收藏 / 下载 / 删除）                                                                                 | `(props: SongListItemProps) => ReactNode`                       | -          |
| `emptyContent`   | 自定义空状态 UI；不传时回退内置 `EmptyState`                                                                                            | `ReactNode`                                                     | -          |
| `onDiscover`     | 点击空状态「去发现」文案时的回调（替代硬编码 `<a>`，适配 SPA 路由）                                                                     | `() => void`                                                    | -          |

自定义渲染 API 的类型定义（由 `react-music-kit/AudioPlayer` 导出）：

```ts
import type { ReactNode } from 'react';
import type { SongItem } from 'react-music-kit';

// 以下类型由 react-music-kit/AudioPlayer 导出（根入口也导出）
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
  renderIndex?: (props: SongListItemProps) => ReactNode;
  renderCover?: (props: SongListItemProps) => ReactNode;
  renderInfo?: (props: SongListItemProps) => ReactNode;
  renderDuration?: (props: SongListItemProps) => ReactNode;
  renderActions?: (props: SongListItemProps) => ReactNode;
  emptyContent?: ReactNode;
  onDiscover?: () => void;
}
```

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

### 目录结构

| 文件                                                                                                     | 职责                                                                                                           |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [index.tsx](index.tsx)                                                                                   | 组件主体：调用 `useAudioPlayer`、创建 Context、渲染默认预设 / children、挂载子组件                             |
| [index.less](index.less) / [preset.less](preset.less)                                                    | 组件与默认预设样式（引入自动生效）                                                                             |
| [parts/AlbumCover/index.tsx](parts/AlbumCover/index.tsx)                                                 | 封面 + 内置 Loading（过滤拖拽期 buffering 防闪动）+ 覆盖层                                                     |
| [parts/SongInfo/index.tsx](parts/SongInfo/index.tsx)                                                     | 歌名 / 歌手                                                                                                    |
| [parts/TimeDisplay.tsx](parts/TimeDisplay.tsx)                                                           | 时间展示（真实时长优先，回退歌曲元数据时长）                                                                   |
| [parts/ProgressBar/index.tsx](parts/ProgressBar/index.tsx)                                               | 进度条 + 缓冲条（订阅时间 store / 物理 store，`seeking` 状态解锁 + `isDraggingRef` 防闪动）                    |
| [parts/PlayButton.tsx](parts/PlayButton.tsx)                                                             | 播放 / 暂停（意图态 + 就绪态综合判定图标；空列表 `no_list`）                                                   |
| [parts/PrevButton.tsx](parts/PrevButton.tsx) / [parts/NextButton.tsx](parts/NextButton.tsx)              | 上一首 / 下一首                                                                                                |
| [parts/ModeButton.tsx](parts/ModeButton.tsx)                                                             | 播放模式切换                                                                                                   |
| [parts/MuteButton/index.tsx](parts/MuteButton/index.tsx)                                                 | 静音切换                                                                                                       |
| [parts/VolumeControl.tsx](parts/VolumeControl.tsx)                                                       | 音量滑块 + 静音薄封装：订阅 store 状态，复用 `_internal/VolumeControl`（`orientation` 水平/垂直 Popover 模式） |
| [parts/PlaybackRateControl.tsx](parts/PlaybackRateControl.tsx)                                           | 倍速选择薄封装：订阅 store 状态，复用 `_internal/PlaybackRateControl`（支持 `options`；空列表 `no_list` 禁用） |
| [../../shared/_internal/pc/PlaybackRateControl](../../shared/_internal/pc/PlaybackRateControl)           | 共享倍速选择器实现（`PlaybackRateOption` / `DEFAULT_PLAYBACK_RATES` / 归一化校验）                             |
| [../../shared/_internal/pc/VolumeControl](../../shared/_internal/pc/VolumeControl)                       | 共享音量滑块实现（水平 / 垂直 Popover 两种形态）                                                               |
| [../../shared/_internal/pc/ProgressSlider](../../shared/_internal/pc/ProgressSlider)                     | 共享进度条实现（顶层 Slider + 底层缓冲 Progress）                                                              |
| [parts/PlayListControl/index.tsx](parts/PlayListControl/index.tsx)                                       | 列表入口 + Ant Design Popover 弹层（注入 `isOpen` / `closePopover`；命名空间挂 `PlayList`）                    |
| [parts/PlayList/index.tsx](parts/PlayList/index.tsx)                                                     | 播放列表主体（常驻/弹窗双形态、BetterScroll、切歌/删除/清空、滚动定位、插槽定制）                              |
| [parts/PlayList/Header.tsx](parts/PlayList/Header.tsx)                                                   | 列表头部（标题 / 数量 / 清空确认 / 关闭按钮，可整体替换）                                                      |
| [parts/PlayList/SongItem.tsx](parts/PlayList/SongItem.tsx)                                               | 列表项（序号/波浪、封面、信息、时长、操作按钮，各区可插槽替换）                                                |
| [parts/PlayList/EmptyState.tsx](parts/PlayList/EmptyState.tsx)                                           | 空态（插图 + 「去发现」回调，可 `emptyContent` 替换）                                                          |
| [parts/PlayList/types.ts](parts/PlayList/types.ts)                                                       | `PlayListProps` / `SongListItemProps` 等类型定义                                                               |
| [components/Loading/index.tsx](components/Loading/index.tsx)                                             | 封面加载态 Loading 组件                                                                                        |
| [components/Wave/index.tsx](components/Wave/index.tsx)                                                   | 列表项当前歌曲播放波浪动画                                                                                     |
| [../../hooks/player/context.ts](../../hooks/player/context.ts)                                           | `AudioPlayerContext`（仅存放 `audioId`，供子组件与配套 Hooks 解析实例）                                        |
| [../../hooks/player/instances.ts](../../hooks/player/instances.ts)                                       | `usePlayerInstances`：显式 `audioId` → Context → `"__default__"` 的实例解析与 store 获取                       |
| [../../hooks/player/hooks/usePlayerStore.ts](../../hooks/player/hooks/usePlayerStore.ts)                 | `usePlayerStore` 实现                                                                                          |
| [../../hooks/player/hooks/usePlayerPhysicalStore.ts](../../hooks/player/hooks/usePlayerPhysicalStore.ts) | `usePlayerPhysicalStore` 实现                                                                                  |
| [../../hooks/player/hooks/usePlaybackTimeStore.ts](../../hooks/player/hooks/usePlaybackTimeStore.ts)     | `usePlaybackTimeStore` 实现                                                                                    |
| [../../hooks/player/hooks/usePlayerActions.ts](../../hooks/player/hooks/usePlayerActions.ts)             | `usePlayerActions` 实现（含未注册兜底 Proxy）                                                                  |

### 核心机制

#### 1. 多实例隔离（`audioId`）

```
<AudioPlayer audioId="sidebar" />
   │ useAudioPlayer({ ...props, audioId: "sidebar" })
   ▼
getOrCreatePlayerStore("sidebar")          ← player-store_sidebar（localStorage，意图/列表/音量）
getOrCreatePlayerPhysicalStore("sidebar")  ← 物理态（非持久化，高频写回零落盘）
getOrCreatePlaybackTimeStore("sidebar")    ← 高精度时间
playerControllerStore.controllers["sidebar"] ← 控制器注册
   │
   ▼
AudioPlayerContext value = { audioId: "sidebar" }
   └─ 子组件 / usePlayerStore / usePlayerPhysicalStore / usePlayerActions 默认使用 "sidebar"
```

- 不同 `audioId` 的播放器互不影响（各自独立的 `<audio>`、播放列表、时间、控制器）；
- 相同 `audioId` 挂载多个 `AudioPlayer` 会共享 store 状态，且**后挂载的会覆盖控制器注册**，业务上应避免；
- 默认 id 为 `"__default__"`；使用相同 `audioId` 的组件与 Hooks 会共享同一套 store / 控制器。

#### 2. 默认预设布局（[index.tsx](index.tsx)）

不传 `children` 时渲染默认控制栏（`children || defaultPreset`）：

```
┌ left ─────────────────────────────┐ ┌ middle ┐ ┌ right ──────────────────────────┐
│ AlbumCover  SongInfo  TimeDisplay │ │ Prev   │ │ Mode Playlist Rate Volume        │
│ ProgressBar                       │ │ Play   │ │                                  │
│                                   │ │ Next   │ │                                  │
└───────────────────────────────────┘ └────────┘ └──────────────────────────────────┘
```

#### 3. 状态来源

- 子组件不接收播放状态 props，而是按 `audioId` 直接订阅 store：
  - 歌曲信息 / 列表 / 播放模式 / 音量：`usePlayerStore`；
  - 真实播放状态 / 时长 / 缓冲 / 直播等物理态：`usePlayerPhysicalStore`（非持久化）；
  - 高精度进度：`usePlaybackTimeStore`（`useAudioPlayer` 的 rAF 同步写入）；
  - 操作方法（含播放列表操作）：`usePlayerActions`（`useAudioPlayer` 挂载时注册到控制器 store 的 Proxy）。
- 配套 Hooks 与 `PlayList` 支持显式 `audioId`，可在组件树任意位置使用；其余内置子组件依赖 `AudioPlayerContext`，需放在 `<AudioPlayer>` 内（或使用配套 Hooks 自行渲染）。

#### 4. 进度条与拖拽（含缓冲条与防闪动）

`ProgressBar` 按 `audioId` 从多个 store 订阅，拖动与播放进度互不干扰：

- **播放进度**：`usePlaybackTimeStore(selectPlaybackTimeSeconds)` 秒级进度；**缓冲进度**：`usePlayerPhysicalStore(selectBufferedPercent)`（物理 store 的派生 selector，`buffered` 最后一个区间 ÷ `duration`，封顶 100）；
- **双层渲染**：底层 Ant Design `Progress` 灰条展示缓冲百分比，顶层 `Slider` 负责交互；
- **拖动预览**：`onChange` 只更新本地 `previewTime`（不与真实进度互相打架），抬起 `onSeek((value / 100) * duration)` 定位并确保播放；
- **防闪动**：`isDraggingRef`（ref 而非 state，避免拖拽高频重渲染）标记「用户是否正在拖拽」，抬起不再手动清理状态或依赖定时器，而是订阅物理 store 的 `seeking`——`!seeking && isDraggingRef.current` 时解锁并清空 `previewTime`，恢复跟随播放进度（避免了定时器与 `seeked` 事件竞争造成的闪动）。⚠️ 此 ref 不可误删：删除后「点击进度条但未改变时间」等场景会导致 `previewTime` 无法清空、进度条卡在预览值发生假死/闪动。

### 使用场景

1. **完整播放器**：一行接入，适合底部播放条 / 独立播放页。
2. **空列表 + 运行时填充**：不传 `defaultPlayList`，用 `addSongsAndPlay` / `addToPlaylist` 等操作按需填充列表（用户搜索选歌、外部数据源推送等场景）。
3. **品牌化自定义 UI**：子组件自由组合，或用配套 Hooks 自行渲染。
4. **多播放器共存**：如主播放器 + 侧边栏迷你播放器，使用不同 `audioId` 隔离。
5. **全局控制**：在任意组件用 `usePlayerActions("audioId")` 控制指定实例，无需依赖组件树。
6. **歌词 / 频谱联动**：把 `usePlayerPhysicalStore((s) => s.audioEl)` 交给 [AudioVisualizer](../../shared/components/AudioVisualizer/README.md)，或把 `usePlaybackTimeStore` 的时间传给 [Lrc](../../shared/components/Lrc/README.md) / [Yrc](../../shared/components/Yrc/README.md) / [KaraokeLyric](../../shared/components/KaraokeLyric/README.md)。

### 主题定制（CSS 变量 / 暗色模式）

所有颜色、圆角、字号均已收拢到 CSS 变量（[variables.less](../../../styles/variables.less)），分三级：

| 层级       | 前缀                        | 用途                                                                   |
| ---------- | --------------------------- | ---------------------------------------------------------------------- |
| 调色板     | `--music-kit-color-*`       | 基础色（灰阶 / 主色），业务一般不需要直接改                            |
| **语义层** | `--music-kit-*`             | **主题定制入口**：primary / bg / text / border / radius / font-size 等 |
| 组件层     | `--lyric-*` / `--karaoke-*` | 单个组件微调（Lrc / Yrc / KaraokeLyric）                               |

**内置暗色主题**：在任意根节点挂 `data-theme="dark"` 即生效（`<html data-theme="dark">` 或局部容器均可）：

```tsx | pure
<html data-theme="dark">
  <AudioPlayer ... />
</html>
```

**业务自定义主题**：只需覆盖语义层变量（挂在自己的类 / `:root` 上均可，CSS 优先级自然决定）：

```css
.my-theme {
  --music-kit-primary: #1677ff;
  --music-kit-bg: #ffffff;
  --music-kit-text: #1f2329;
  --music-kit-text-secondary: #646a73;
  --music-kit-radius-lg: 12px;
  --music-kit-font-size-lg: 18px;
}
```

KTV 歌词（`KaraokeLyric`）自成一系（深色舞台风），覆盖 `--karaoke-bg` / `--karaoke-text` / `--karaoke-highlight` 等组件变量换色；Lrc / Yrc 通过 `--lyric-active-color` 等变量定制。

### 注意事项

- **`service` 必填**：未提供时无法取到播放地址，`useAudioPlayer` 会暂停并停止播放意图。
- **内置子组件的 `audioId` 依赖 `AudioPlayerContext`**：`PlayList` 支持 `audioId` prop，可在 `AudioPlayer` 外独立使用；其余内置子组件需放在 `<AudioPlayer>` 内使用，或在业务组件中用 `usePlayerStore(selector, audioId)` 等 hooks 显式传 `audioId` 自行渲染。
- **多实例同 id 冲突**：同一 `audioId` 只应挂载一个 `AudioPlayer`（控制器后注册会覆盖先前注册）。
- **持久化**：player store 只持久化 `playList` / `currentPlayingSongId` / `playMode` / `volume`（key 为 `player-store_${audioId}`），物理态与时间 store 不落盘；同一 `audioId` 下次挂载会恢复上次的列表与音量。
- **操作兜底**：`usePlayerActions` 未注册时返回兜底 Proxy（**调用时实时解析**：已注册则委托真实方法，挂载窗口调用也安全）；真未注册时调用不报错但也不生效（适合 SSR / 播放器未挂载阶段），开发环境对被吞掉的调用输出警告。
- **空列表时播放控制空转**：不传 `defaultPlayList` 且未添加歌曲时，播放/切歌等操作不会生效（意图层有防御）；先通过 `addSongsAndPlay` / `addToPlaylist` 填充列表。
- **频谱 / 淡入淡出需自行开启 CORS**：`AudioPlayer` 不强制 `crossOrigin`；需要频谱分析或淡入淡出（`behaviors.fade.enabled`）时传入 `crossOrigin="anonymous"` 并确保资源服务器返回 CORS 头。淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级**（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。
- **切歌期间进度短暂归零**：换源瞬间 `duration` / 进度 / 缓冲百分比会重置，UI 需容忍过渡（可结合 `isReady` / `buffering` 展示加载态）。
- **拖拽解锁依赖物理 `seeking` 状态**：抬起后若底层未产生实际 seek（如点击进度条原位置，`seeking` 不变化），拖拽锁定与预览态不会被清理、进度停留在预览值。这是「防闪动」设计的取舍。
- **SSR 安全**：音频元素在 `useEffect` 中创建，store 持久化对 `window` 做了守卫，服务端渲染输出静态 UI。
