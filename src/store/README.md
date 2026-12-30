---
title: Store 状态管理
order: 1
nav:
  title: Store
  order: 2
group:
  title: 状态管理
  order: 4
mobile: false
---

# Store 状态管理

## 何时使用

播放器状态层，基于 **Zustand 5**，由四个相互解耦的 store 组成，均支持**按 `audioId` 分实例**：

| Store                                       | 职责                                             | 持久化                                                    |
| ------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| player store（`usePlayerStore`）            | 播放器主状态：意图态 + 音量 + 播放列表操作       | ✅ persist（localStorage，key `player-store_${storeId}`） |
| physical store（`usePlayerPhysicalStore`）  | 物理态：真实在播 / 时长 / 缓冲 / 直播等高频状态  | ❌                                                        |
| time store（`usePlaybackTimeStore`）        | 高精度播放时间（毫秒，供逐字歌词等高频消费）     | ❌                                                        |
| controller store（`playerControllerStore`） | 播放器控制器注册中心（按 id 分键的全局操作方法） | ❌                                                        |

另有一个**不对外暴露**的 history store（内部模块）：播放历史流水 + 最近播放视图，按账号 namespace 隔离，持久化 storage 由业务注入（Web localStorage / 小程序 wx / RN AsyncStorage），业务侧统一通过 `useHistory`（`react-music-kit/hooks`）读写。

- 需要**播放列表 / 播放模式 / 音量等用户意图状态**时，读写 player store；
- 需要**真实播放状态**（在播 / 时长 / 缓冲 / 静音 / 倍速等）时，订阅 physical store；
- 需要**逐字歌词级高精度进度**时，订阅 time store；
- 需要**全局操作播放器**时，通过 `usePlayerActions(audioId)`（内部来自 controller store）；业务层优先使用 [`useAudioPlayer`](../hooks/useAudioPlayer/README.md) 与 `usePlayerActions`，而非直接操作底层 store；
- **意图态 / 物理态分离**：用户意图（想播 / 想切歌）与音频真实状态分**两个 store** 存储，store 内部**绝不调用 `audio.play()`**；
- **物理态独立非持久化**：物理态随媒体事件高频变化（progress / waiting / playing…），若放在 persist store 里每次 `set` 都会序列化整份白名单落盘——因此拆成独立 store（与 time store 同构），高频写回零落盘开销；
- **多实例隔离**：四个 store 都按 `audioId` 获取实例，不同播放器互不影响；默认实例 id 为 `__default__`；
- **与 Hook 分层**：状态归 store，逻辑归 [`useAudioPlayer`](../hooks/useAudioPlayer/README.md)——`useAudioPlayer` 监听意图态变化驱动音频，再把物理态写回 physical store；
- **导出入口**：
  - selectors 与状态类型统一由 `src/selectors/index.ts` 导出，对应包内子路径 `react-music-kit/selectors`（导出各 store 的 selectors 与 `PlayerState` / `PhysicalState` / `PlaybackTimeState` 类型）；
  - React 订阅 hooks（`usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` / `usePlayerActions`）位于 `src/hooks/player`，从 `src/hooks`（包内子路径 `react-music-kit/hooks`）导出；
  - vanilla 实例工厂（`getOrCreatePlayerStore` / `getOrCreatePlayerPhysicalStore` / `getOrCreatePlaybackTimeStore`）与控制器方法位于各子模块的 `core.ts` 与 `controller/index.ts`，属于内部实现，不通过包入口导出。

## 代码演示

### 基本读写（player store）

挂载播放器后，通过 `usePlayerStore(selector, audioId)` 订阅意图态 / 音量，通过 `usePlayerActions(audioId)` 调用列表与播放操作：

<code src="./demo/basic.tsx"></code>

### 多实例隔离（audioId）

不同 `audioId` 对应各自独立的 player / physical / time store 与持久化 key，读写互不影响：

<code src="./demo/multi-instance.tsx"></code>

### 物理态与高精度时间（配合 useAudioPlayer）

`useAudioPlayer` 驱动音频后，把真实物理态写入 physical store、把 rAF 级进度写入 time store；组件按 `audioId` 订阅对应实例即可：

<code src="./demo/physical-time.tsx"></code>

### 高精度时间订阅

`usePlaybackTimeStore` 负责 React 订阅时间 store；毫秒值由 `useAudioPlayer` 的 rAF 循环同步写入，切歌时自动重置：

<code src="./demo/time.tsx"></code>

## API

### `usePlayerStore`：播放器状态（持久化）

#### 实例 API

React 订阅 Hook 位于 [`hooks/player/hooks/usePlayerStore.ts`](../hooks/player/hooks/usePlayerStore.ts)（经 `src/hooks/player` 导出）；vanilla 工厂位于 [`player/core.ts`](player/core.ts)：

| API                                  | 说明                                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usePlayerStore(selector, audioId?)` | React Hook：获取 / 创建指定实例并订阅；`audioId` 优先级为「显式传入 → `AudioPlayerContext.audioId` → `__default__`」；selector 参数类型为 `PlayerState`（只读状态，不含 action） |
| `createPlayerStore(storeId)`         | 创建全新 vanilla 实例（带 persist + 节流落盘）                                                                                                                                   |
| `getOrCreatePlayerStore(storeId?)`   | 获取 / 创建 vanilla store 实例（非 React 环境直接读写用），默认 `__default__`；`getState()` 返回含状态的 `PlayerStore`（可调用 action）                                          |
| `hasPlayerStore(storeId?)`           | 判断指定实例是否已创建                                                                                                                                                           |
| `removePlayerStore(storeId?)`        | 删除指定实例的内存缓存（**不删除** localStorage 数据；调用前确保无组件仍订阅该实例，否则新旧引用会分裂）                                                                         |
| `PlayerStoreApi`                     | 实例类型（`createPlayerStore` 的返回值类型）                                                                                                                                     |

#### 状态（`PlayerState` = 意图态 + 音量）

**意图态（Intent）**——用户「想」让音频处于什么状态。由 UI 业务逻辑写入，`useAudioPlayer` 监听并据此执行物理操作。⚠️ **store 内部绝不调用 `audio.play()`，只更新此层**。

| 字段                   | 类型             | 默认值     | 说明                                          |
| ---------------------- | ---------------- | ---------- | --------------------------------------------- |
| `isPlaying`            | `boolean`        | `false`    | 播放意图                                      |
| `playMode`             | `PlayMode`       | `"single"` | 播放模式：`single \| loop \| order \| random` |
| `currentPlayingSongId` | `number \| null` | `null`     | 当前播放歌曲 id（唯一值，不依赖列表下标）     |
| `playList`             | `SongItem[]`     | `[]`       | 播放列表                                      |
| `volume`               | `number`         | `0.3`      | 音量（持久化的用户设置，与 audio 双向同步）   |

> ⚠️ **物理态不在此 store**：`playing` / `duration` / `isReady` / `audioEl` / `buffering` / `buffered` / `ended` / `isLive` / `seeking` / `muted` / `preservesPitch` / `playbackRate` 已拆分到 physical store。

#### 动作（`PlayerActions`）

`PlayerActions` = `IntentActions` + `IPlaylistActions`（类型定义见 [`player/types.ts`](player/types.ts) 与 [`types/player/player-state.ts`](../types/player/player-state.ts)）：

| 动作                            | 说明                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `setIsPlaying(v)`               | 写播放意图                                                                                                         |
| `setPlayMode(mode)`             | 切换播放模式                                                                                                       |
| `setCurrentPlayingSongId(id)`   | 指定当前歌曲（`useAudioPlayer` 对账后自动加载）                                                                    |
| `setVolume(v)`                  | 写音量（持久化；由 `useAudioPlayer` 的 `useVolumeSync` 在 audio → store 方向调用）                                 |
| `switchToPlaylistSong(song)`    | 播放单曲：不在列表则加入，切换目标 ID，意图置为播放                                                                |
| `removeFromPlaylist(id)`        | 移除单曲；移除的是当前歌曲时**自动接位**（原下一首，末尾回绕到第一首；列表空则停止）                               |
| `clearPlaylist()`               | 清空列表并停止播放                                                                                                 |
| `addToPlaylist(songs)`          | 合并追加（Map 按 id 去重，全部重复时不更新引用）；无有效当前歌曲时自动选中列表第一首（用于预加载，不改变播放意图） |
| `addSongsAndPlay(songs)`        | 合并列表并播放传入列表的第一首                                                                                     |
| `insertToPlaylist(songs, i)`    | 指定位置插入（按 id 去重，不改变当前播放歌曲；列表空时自动设第一首为当前）                                         |
| `movePlaylistSong(from, to)`    | 拖拽排序原语：移动列表项位置，不改变当前播放歌曲                                                                   |
| `replacePlaylist(songs, keep?)` | 整体替换播放列表；keepCurrent 默认 true，尝试保留当前歌曲                                                          |

> **业务层推荐出口**：8 个列表操作在 `useAudioPlayer` 返回值、`usePlayerActions(audioId)` 中同样暴露（与 store action 是同一批函数），不必直接依赖底层 store 方法；`usePlayerStore` 的 selector 类型为 `PlayerState`，不含 action，意图 setters 通常通过 `useAudioPlayer` 的 `onPlay` / `onPause` / `onTogglePlay` 等封装间接触发（非 React 场景可用 `getOrCreatePlayerStore().getState()` 直接调用）。

#### 持久化（[player/persist.ts](player/persist.ts)）

- **按实例分 key**：`player-store_${storeId}`（默认实例为 `player-store___default__`，自定义 `audioId` 时即 `player-store_${audioId}`）；
- **落盘字段**：`playList`、`currentPlayingSongId`、`playMode`、`volume`（`partialize` 白名单）；物理态在独立的非持久化 store，不落盘；
- **节流落盘**：persist 中间件每次 `set` 都会落盘，本 store 的写入都是业务级（意图 / 列表 / 音量），用 `createThrottledStorage` 合并快速连续写入（自动接播、批量列表操作、音量拖拽）；`PERSIST_THROTTLE_MS = 500`，`pagehide` / 页面隐藏时立即 flush，**读（rehydrate）保持同步**，挂载时能同步取到持久化音量。每个实例使用独立节流器（pending 槽位单份，多实例共用会互相覆盖）；
- **`merge` 校验恢复数据**：列表必须为数组、`currentPlayingSongId` 必须存在于列表中（否则回退第一首）、播放模式必须合法、音量必须 0~1——防止脏数据；
- **SSR 容错**：`typeof window === "undefined"` 时返回空 storage 适配器。

#### Selectors（[player/selectors.ts](player/selectors.ts)，从 `react-music-kit/selectors` 导出）

| Selector                                                | 说明                                                                                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `selectPlayList` / `selectIsPlaying` / `selectPlayMode` | 意图态直接字段                                                                      |
| `selectCurrentPlayingSongId` / `selectVolume`           | 直接字段                                                                            |
| `selectCurrentSong`                                     | **派生**：`playList` 中 id 匹配的歌曲对象（WeakMap 引用缓存 memo，找不到为 `null`） |

### `usePlayerPhysicalStore`：物理态（非持久化）

音频元素「真实」状态。由 `useAudioPlayer` 监听 Audio 事件后单向写入（`useBatchStateSync` / `useFullPhysicalSync`），UI 展示「真实在播」以此为准。**无持久化**（与 time store 同构），物理态随媒体事件高频变化也不会触发任何 localStorage 开销。注意：**音量不在此处**——音量是持久化的用户设置，保留在 player store。

#### 实例 API

React 订阅 Hook 位于 [`hooks/player/hooks/usePlayerPhysicalStore.ts`](../hooks/player/hooks/usePlayerPhysicalStore.ts)；vanilla 工厂位于 [`physical/core.ts`](physical/core.ts)：

| API                                          | 说明                                                              |
| -------------------------------------------- | ----------------------------------------------------------------- |
| `usePlayerPhysicalStore(selector, audioId?)` | React Hook：获取 / 创建指定实例并订阅；`audioId` 默认解析规则同上 |
| `createPlayerPhysicalStore()`                | 创建全新 vanilla 实例（无持久化，纯内存）                         |
| `getOrCreatePlayerPhysicalStore(storeId?)`   | 获取 / 创建指定 id 的 vanilla 实例（非 React 环境直接读写用）     |
| `hasPlayerPhysicalStore(storeId?)`           | 判断指定实例是否已创建                                            |
| `removePlayerPhysicalStore(storeId?)`        | 删除指定实例缓存（播放器彻底卸载 / 关闭时调用）                   |

#### 状态与动作

| 成员                   | 类型                       | 说明                                                                   |
| ---------------------- | -------------------------- | ---------------------------------------------------------------------- |
| `audioEl`              | `HTMLAudioElement \| null` | 底层真实 audio 元素（频谱分析等底层需求使用）                          |
| `playing`              | `boolean`                  | 物理播放状态（事件驱动）                                               |
| `duration`             | `number`                   | 真实时长（秒）                                                         |
| `playbackRate`         | `number`                   | 倍速                                                                   |
| `isReady`              | `boolean`                  | 音频已就绪（canplay）                                                  |
| `buffering`            | `boolean`                  | 是否正在缓冲等待数据                                                   |
| `buffered`             | `BufferedRange[]`          | 已缓冲区间列表 `{ start, end }[]`                                      |
| `ended`                | `boolean`                  | 是否播放完毕                                                           |
| `isLive`               | `boolean`                  | 是否直播流                                                             |
| `seeking`              | `boolean`                  | 是否正在拖动进度                                                       |
| `muted`                | `boolean`                  | 是否静音                                                               |
| `preservesPitch`       | `boolean`                  | 变速时是否保持音调                                                     |
| `batchUpdate(payload)` | action                     | **内部专用**：只写真正变化的字段，全部相等时跳过通知（订阅者不重渲染） |
| `reset()`              | action                     | **内部专用**：复位全部物理态（`useAudioPlayer` 卸载时调用）            |

#### Selectors（[physical/selectors.ts](physical/selectors.ts)，从 `react-music-kit/selectors` 导出）

| Selector                                                                                                                         | 说明                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `selectPlaying` / `selectIsReady` / `selectDuration` / `selectPlaybackRate` / `selectAudioEl`                                    | 直接字段                                                                    |
| `selectBuffering` / `selectBuffered` / `selectEnded` / `selectIsLive` / `selectSeeking` / `selectMuted` / `selectPreservesPitch` | 直接字段                                                                    |
| `selectBufferedEnd`                                                                                                              | **派生**：最后一个缓冲区间的结束时间（秒），无缓冲时为 `0`（引用缓存 memo） |
| `selectBufferedPercent`                                                                                                          | **派生**：缓冲百分比（0~100，结合 `duration`，封顶 100）                    |
| `selectHasBuffered`                                                                                                              | **派生**：是否已有缓冲数据                                                  |

### `usePlaybackTimeStore`：高精度时间（非持久化）

专供逐字歌词、高精度进度条等高频消费方使用；由 [`useAudioPlayer`](../hooks/useAudioPlayer/README.md) 的 `useRafTimeSync` 在播放期间以 rAF 频率写入（按 `audioId` 分实例，暂停时同步一次最终位置）。**切歌时 `useAudioPlayer` 会强制调用 `reset()` 归零**，避免新歌加载初期消费到旧歌残留的毫秒值。

#### 实例 API

React 订阅 Hook 位于 [`hooks/player/hooks/usePlaybackTimeStore.ts`](../hooks/player/hooks/usePlaybackTimeStore.ts)；vanilla 工厂位于 [`time/core.ts`](time/core.ts)：

| API                                        | 说明                                                              |
| ------------------------------------------ | ----------------------------------------------------------------- |
| `usePlaybackTimeStore(selector, audioId?)` | React Hook：获取 / 创建指定实例并订阅；`audioId` 默认解析规则同上 |
| `createPlaybackTimeStore()`                | 创建全新 vanilla 实例（无持久化，纯内存）                         |
| `getOrCreatePlaybackTimeStore(storeId?)`   | 获取 / 创建指定 id 的 vanilla 实例（非 React 环境直接读写用）     |
| `hasPlaybackTimeStore(storeId?)`           | 判断指定实例是否已创建                                            |
| `removePlaybackTimeStore(storeId?)`        | 删除指定实例缓存（播放器彻底卸载 / 关闭时调用）                   |

#### 成员

| 成员                               | 类型     | 说明                                                                     |
| ---------------------------------- | -------- | ------------------------------------------------------------------------ |
| `currentTimeMs`                    | `number` | 高精度播放时间（毫秒）                                                   |
| `setCurrentTimeBySeconds(seconds)` | action   | 按秒设置（内部 × 1000）                                                  |
| `setCurrentTimeByMs(ms)`           | action   | 按毫秒设置                                                               |
| `reset()`                          | action   | 重置为 0                                                                 |
| `selectPlaybackTimeMs`             | selector | 毫秒值（从 `react-music-kit/selectors` 导出）                            |
| `selectPlaybackTimeSeconds`        | selector | 派生：秒值（避免使用方手动除 1000，从 `react-music-kit/selectors` 导出） |

### `playerControllerStore`：控制器注册中心

`useAudioPlayer` 挂载时通过 Proxy 把**最新**操作方法按 `audioId` 注册进来、卸载时注销；业务侧用 [`usePlayerActions(audioId)`](../hooks/player/hooks/usePlayerActions.ts)（含兜底）取用。控制器模块位于 [`controller/index.ts`](controller/index.ts)：

| 成员                                                                           | 说明                                                                                                            |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `playerControllerStore`                                                        | 全局单例控制器注册中心（vanilla store，`controller/core.ts`）                                                   |
| `controllers`                                                                  | 当前注册的控制器表：`Record<string, IPlayerActions \| null>`                                                    |
| `register(id, controller)`                                                     | 注册（`useAudioPlayer` 挂载时调用，id 即 `audioId`）                                                            |
| `unregister(id, controller?)`                                                  | 注销（`useAudioPlayer` 卸载时调用；传入 controller 时仅在当前注册引用一致时才删除，避免误删后挂载覆盖的新实例） |
| `getController(id)`                                                            | 获取指定 id 的控制器（不存在时 `null`）                                                                         |
| `registerController(id, controller)` / `unregisterController(id, controller?)` | 对全局单例的注册 / 注销封装（供 `useAudioPlayer` 调用）                                                         |
| `createPlayerControllerStore()`                                                | 创建独立的控制器注册中心（纯 vanilla，不依赖 React）                                                            |
| `selectController(id)`                                                         | 返回 selector：取指定 id 的控制器（不存在时 `null`，从 `src/store/controller` 导出）                            |

设计要点：

- **Proxy 转发**：外部拿到的是稳定引用，每次调用转发到 `useAudioPlayer` 内部**最新**的方法闭包（避免注册时快照过期）；
- **按 audioId 分键**：不同实例的控制器互不覆盖，支持多播放器共存；
- **兜底空方法**：指定 id 未注册时 `usePlayerActions(id)` 返回一组 no-op（任意方法返回 `Promise.resolve()`），调用不会报错（开发环境输出告警）；
- **同 id 覆盖**：同一 `audioId` 挂载多个 `useAudioPlayer` 时后挂载的覆盖注册（开发环境会告警），业务上应保证同 id 单实例。

## 说明

### 目录结构

| 文件                                                     | 职责                                                                                                                                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [selectors/index.ts](../selectors/index.ts)              | 公共选择器出口：导出 player / physical / time 三个子模块的 selectors 与状态类型（对应 `react-music-kit/selectors`；React hooks 在 `src/hooks/player`，vanilla 工厂在各自 `core.ts`） |
| [player/core.ts](player/core.ts)                         | `createPlayerStore` / `getOrCreatePlayerStore` / `hasPlayerStore` / `removePlayerStore`（按 id 缓存的 vanilla store + persist）                                                      |
| [player/types.ts](player/types.ts)                       | 意图态 + 音量类型、意图 / 列表动作、持久化类型定义                                                                                                                                   |
| [player/state.ts](player/state.ts)                       | 初始状态（意图态 + 音量）                                                                                                                                                            |
| [player/persist.ts](player/persist.ts)                   | 持久化配置：按实例命名、白名单、校验合并、SSR 容错、节流落盘                                                                                                                         |
| [player/selectors.ts](player/selectors.ts)               | 意图态 / 音量 selector 与派生 selector（`selectCurrentSong` 引用缓存 memo）                                                                                                          |
| [player/actions/intent.ts](player/actions/intent.ts)     | 意图态 setters + `setVolume`                                                                                                                                                         |
| [player/actions/playlist.ts](player/actions/playlist.ts) | 播放列表业务操作（切歌 / 删除 / 清空 / 合并）                                                                                                                                        |
| [physical/](physical/)                                   | 物理态 store（非持久化，按 id 缓存；core / state / actions / selectors / types）                                                                                                     |
| [time/](time/)                                           | 高精度时间 store（按 id 缓存；core / state / actions / selectors / types）                                                                                                           |
| [controller/](controller/)                               | 控制器注册中心（按 id 分键；core / actions / selectors / types）                                                                                                                     |
| [utils/memoizedSelector.ts](utils/memoizedSelector.ts)   | 派生 selector 的引用缓存包装（player / physical 共用）                                                                                                                               |

> 配套的 React 订阅 hooks 位于 `src/hooks/player`：[usePlayerStore](../hooks/player/hooks/usePlayerStore.ts) / [usePlayerPhysicalStore](../hooks/player/hooks/usePlayerPhysicalStore.ts) / [usePlaybackTimeStore](../hooks/player/hooks/usePlaybackTimeStore.ts) / [usePlayerActions](../hooks/player/hooks/usePlayerActions.ts)。

### 使用场景

1. **UI 订阅渲染**：播放列表（[AudioPlayer/PlayList](../pc/components/AudioPlayer/parts/PlayList/index.tsx)）、歌曲信息（[AudioPlayer/SongInfo](../pc/components/AudioPlayer/parts/SongInfo/index.tsx)）直接订阅 `usePlayerStore(selector, audioId)` 渲染，与 Hook 返回值无关；
2. **真实播放状态**：播放按钮、进度条、缓冲展示订阅 `usePlayerPhysicalStore(selector, audioId)`；
3. **歌词联动**：[Lrc](../shared/components/Lrc/README.md) / [Yrc](../shared/components/Yrc/README.md) / [KaraokeLyric](../shared/components/KaraokeLyric/README.md) 的 `currentTimeMs` 通常由父组件订阅 `usePlaybackTimeStore` 后传入；
4. **全局控制**：任意组件用 `usePlayerActions(audioId)` 拿指定实例的全局操作（含兜底），无需层层传 props；
5. **多播放器**：不同 `audioId` 各自持有一套 player / physical / time store + 控制器 + 持久化数据；
6. **状态持久化**：播放列表 / 当前歌曲 / 播放模式 / 音量刷新恢复（页面恢复时不自动播放）。

### 注意事项

- **意图态与物理态不要混用**：UI 业务操作只写意图态（`setIsPlaying` / `setCurrentPlayingSongId` / `setVolume` / 播放列表 action）；`playing` / `duration` / `isReady` / `buffering` 等物理态在 `usePlayerPhysicalStore`，是音频事件驱动的**只读**状态，业务层直接改会造成对账混乱；
- **`batchUpdate` / `reset` 是内部通道**：由 `useAudioPlayer` 专用（`useBatchStateSync` / `useFullPhysicalSync` / 卸载清理），业务层请使用意图态 action；
- **切歌 = 改 store 而非命令式调用**：`switchToPlaylistSong` / `removeFromPlaylist` / `addSongsAndPlay` 只更新状态，`useAudioPlayer` 的对账 effect 检测到 `currentPlayingSongId` 变化后自动加载与播放。业务层调用这些方法的推荐出口是 `useAudioPlayer` 返回值 / `usePlayerActions(audioId)`（同一批函数），不必直接订阅 store action；
- **持久化字段有白名单**：只有 `playList` / `currentPlayingSongId` / `playMode` / `volume` 落盘；恢复数据会经过校验合并；每个 `audioId` 独立 key；
- **默认实例 id 为 `__default__`**：读取状态、取控制器时若播放器使用自定义 `audioId`，记得把 id 传进去，否则拿到的是另一个实例的数据；`AudioPlayer` 内部的 hooks 会自动读取 Context 中的 `audioId`；
- **physical / time store 无持久化**：刷新页面后回到初始值（时间 0、物理态复位），由 `useAudioPlayer` 在播放时重新写入；
- **卸载会自动复位**：`useAudioPlayer` 卸载时复位 physical store（`reset()`，音量在 player store 不受影响）并清零 time store——播放器不在时，物理态回到初始值而不是残留「播放中」快照；
- **控制器同 id 单例**：一个 `audioId` 只应对应一个 `useAudioPlayer` 实例（开发环境重复注册会告警）；彻底销毁临时实例可显式调用 `removePlayerStore` / `removePlayerPhysicalStore` / `removePlaybackTimeStore`；
- **派生 selector 带引用缓存**：`selectCurrentSong` / `selectBuffered*` 以输入引用为键做 memo，物理态高频写回时不再反复执行全列表 `find`。
