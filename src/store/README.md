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

播放器状态层，基于 **Zustand 5**，由四个相互解耦的 store 组成，均支持**按 `audioId` 分实例**。业务侧不直接操作底层 store——通过 **React 订阅 Hooks**（`react-music-kit/hooks`）读状态、通过 **selectors**（`react-music-kit/selectors`）选字段、通过 **`usePlayerActions(audioId)`** 调命令：

| Store            | 职责                                    | 持久化                                           | 业务入口                     |
| ---------------- | --------------------------------------- | ------------------------------------------------ | ---------------------------- |
| player store     | 意图态（想播/想切歌/列表/模式）+ 音量   | ✅ localStorage（key `player-store_${audioId}`） | `usePlayerStore`             |
| physical store   | 物理态：真实在播 / 时长 / 缓冲 / 直播等 | ❌（高频写回零落盘开销）                         | `usePlayerPhysicalStore`     |
| time store       | 高精度播放时间（毫秒，供逐字歌词消费）  | ❌                                               | `usePlaybackTimeStore`       |
| controller store | 播放器命令操作注册中心（按 id 分键）    | ❌                                               | `usePlayerActions`（含兜底） |

- **意图态 / 物理态分离**：用户意图（想播 / 想切歌）与音频真实状态分**两个 store** 存储，store 内部**绝不调用 `audio.play()`**；
- **多实例隔离（`audioId` 即命名空间）**：四个 store 都按 `audioId` 获取实例——**任意字符串、按业务维度自由组装**（如 `user:${userId}:main` 按账号隔离、`page:home:mini` 页面内多实例），不同值完全隔离、互不影响；默认实例 id 为 `__default__`；
- **与 Hook 分层**：状态归 store，逻辑归 [useAudioPlayer](../hooks/useAudioPlayer/README.md)——`useAudioPlayer` 监听意图态变化驱动音频，再把物理态写回 physical store；
- **快照读写不在此**：`getSnapshot` / `restoreSnapshot` 从 [useAudioPlayer](../hooks/useAudioPlayer/README.md) 返回值或 `AudioPlayer` 的 `onReady` 获取，不经 store hooks。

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

> 本节只列**业务可用**的 API：四个 React 订阅 Hooks + 配套 selectors + 命令操作。vanilla 实例工厂、`batchUpdate` / `reset`、控制器注册等内部通道不在此列（实现位于 `src/store/**/core.ts`）。

### `usePlayerStore`：意图态 + 音量（持久化）

订阅播放器主状态（**只读**，类型 `PlayerState`，不含 action）。`audioId` 解析优先级：「显式传入 → `AudioPlayerContext.audioId` → `__default__`」。

```ts
import { usePlayerStore } from 'react-music-kit/hooks';
import { selectPlayList, selectCurrentSong } from 'react-music-kit/selectors';

const playList = usePlayerStore(selectPlayList, 'my-player');
const currentSong = usePlayerStore(selectCurrentSong); // 默认 __default__
```

**状态字段（`PlayerState`）**：

| 字段                   | 类型             | 默认值     | 说明                                          |
| ---------------------- | ---------------- | ---------- | --------------------------------------------- |
| `isPlaying`            | `boolean`        | `false`    | 播放意图                                      |
| `playMode`             | `PlayMode`       | `"single"` | 播放模式：`single \| loop \| order \| random` |
| `currentPlayingSongId` | `number \| null` | `null`     | 当前播放歌曲 id（唯一值，不依赖列表下标）     |
| `playList`             | `SongItem[]`     | `[]`       | 播放列表                                      |
| `volume`               | `number`         | `0.3`      | 音量（持久化的用户设置，与 audio 双向同步）   |

> ⚠️ 物理态不在此 store：`playing` / `duration` / `buffering` 等真实播放状态见 `usePlayerPhysicalStore`。

**配套 Selectors**：

| Selector                                                | 说明                                                                        |
| ------------------------------------------------------- | --------------------------------------------------------------------------- |
| `selectPlayList` / `selectIsPlaying` / `selectPlayMode` | 意图态直接字段                                                              |
| `selectCurrentPlayingSongId` / `selectVolume`           | 直接字段                                                                    |
| `selectCurrentSong`                                     | **派生**：`playList` 中 id 匹配的歌曲对象（引用缓存 memo，找不到为 `null`） |
| `selectShuffleOrder`                                    | 随机播放洗牌队列（配合 `selectPlayMode === "random"` 展示随机队列，只读）   |

**持久化行为（业务视角）**：

- 落盘字段：`playList` / `currentPlayingSongId` / `playMode` / `volume`（刷新恢复但不自动播放）；恢复数据经校验合并（脏数据回退默认值）；
- 每个 `audioId` 独立 key：`player-store_${audioId}`（如 `audioId="user:123:main"` → `player-store_user:123:main`，多账号数据天然互不覆盖）；
- 写入节流落盘（500ms 合并）+ `pagehide` 立即 flush——业务无需关心落盘时机。

### `usePlayerPhysicalStore`：物理态（非持久化）

订阅音频元素「真实」状态（**只读**，类型 `PhysicalState`）——由 `useAudioPlayer` 监听音频事件后单向写入，UI 展示「真实在播」以此为准。**无持久化**：刷新后回到初始值，播放器重挂载后重新写入。

```ts
import { usePlayerPhysicalStore } from 'react-music-kit/hooks';
import {
  selectPlaying,
  selectDuration,
  selectAudioEl,
} from 'react-music-kit/selectors';

const playing = usePlayerPhysicalStore(selectPlaying);
const duration = usePlayerPhysicalStore(selectDuration);
const audioEl = usePlayerPhysicalStore(selectAudioEl); // 频谱可视化用
```

**状态字段（`PhysicalState`）**：

| 字段             | 类型                       | 说明                              |
| ---------------- | -------------------------- | --------------------------------- |
| `audioEl`        | `HTMLAudioElement \| null` | 底层真实 audio 元素（频谱分析用） |
| `playing`        | `boolean`                  | 物理播放状态（事件驱动）          |
| `duration`       | `number`                   | 真实时长（秒）                    |
| `playbackRate`   | `number`                   | 倍速                              |
| `isReady`        | `boolean`                  | 音频已就绪（canplay）             |
| `buffering`      | `boolean`                  | 是否正在缓冲等待数据              |
| `buffered`       | `BufferedRange[]`          | 已缓冲区间列表 `{ start, end }[]` |
| `ended`          | `boolean`                  | 是否播放完毕                      |
| `isLive`         | `boolean`                  | 是否直播流                        |
| `seeking`        | `boolean`                  | 是否正在拖动进度                  |
| `muted`          | `boolean`                  | 是否静音                          |
| `preservesPitch` | `boolean`                  | 变速时是否保持音调                |

**配套 Selectors**：

| Selector                                                                                                                         | 说明                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `selectPlaying` / `selectIsReady` / `selectDuration` / `selectPlaybackRate` / `selectAudioEl`                                    | 直接字段                                                                    |
| `selectBuffering` / `selectBuffered` / `selectEnded` / `selectIsLive` / `selectSeeking` / `selectMuted` / `selectPreservesPitch` | 直接字段                                                                    |
| `selectBufferedEnd`                                                                                                              | **派生**：最后一个缓冲区间的结束时间（秒），无缓冲时为 `0`（引用缓存 memo） |
| `selectBufferedPercent`                                                                                                          | **派生**：缓冲百分比（0~100，结合 `duration`，封顶 100）                    |
| `selectHasBuffered`                                                                                                              | **派生**：是否已有缓冲数据                                                  |

### `usePlaybackTimeStore`：高精度时间（非持久化）

专供逐字歌词、高精度进度条等高频消费方使用；由 `useAudioPlayer` 的 rAF 循环在播放期间写入（暂停时同步一次最终位置，**切歌时自动归零**）。

```ts
import { usePlaybackTimeStore } from 'react-music-kit/hooks';
import { selectPlaybackTimeMs } from 'react-music-kit/selectors';

const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs);
```

**状态字段**：

| 字段            | 类型     | 说明                   |
| --------------- | -------- | ---------------------- |
| `currentTimeMs` | `number` | 高精度播放时间（毫秒） |

**配套 Selectors**：

| Selector                    | 说明                                                    |
| --------------------------- | ------------------------------------------------------- |
| `selectPlaybackTimeMs`      | 毫秒值（逐字歌词等高频消费）                            |
| `selectPlaybackTimeSeconds` | **派生**：秒值（避免使用方手动 ÷1000，进度条等秒级 UI） |

### `usePlayerActions`：全局命令操作

获取注册在控制器里的**全部命令操作**（含兜底），可在任意组件控制指定实例，无需层层传 props：

```ts
import { usePlayerActions } from 'react-music-kit/hooks';

const { onTogglePlay, playNext, addSongsAndPlay } =
  usePlayerActions('my-player');
```

| 方法                               | 类型                                                 | 说明                                                                                                     |
| ---------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `onTogglePlay`                     | `() => void`                                         | 播放 / 暂停切换（按意图态取反；空列表不响应）                                                            |
| `onPlay` / `onPause`               | `() => void`                                         | 带意图态同步的播放 / 暂停封装（`onPlay` 空列表不播；不暴露底层 `play` / `pause` / `toggle`）             |
| `playNext` / `playPrev`            | `() => void`                                         | 下一首 / 上一首（300ms 节流，列表越界回绕）                                                              |
| `onSwitchPlayMode`                 | `() => void`                                         | 按 `single → loop → order → random` 循环切换模式                                                         |
| `onSeek`                           | `(seconds: number) => void`                          | 跳到指定秒，并**确保播放**（内置校验：没歌 / 底层无资源时拦截，防虚假意图）                              |
| `onSeekForward` / `onSeekBackward` | `() => void`                                         | 快进 / 快退 `timeScale` 秒（快退钳制到 0）                                                               |
| `onVolumeChange`                   | `(volume: number) => void`                           | 设置音量（0 ~ 1，同步写回 store 并持久化）                                                               |
| `onRateChange`                     | `(rate: number) => void`                             | 设置倍速                                                                                                 |
| `onToggleMute` / `mute` / `unmute` | `() => void`                                         | 静音切换 / 静音 / 取消静音（纯物理状态，不经过意图层）                                                   |
| `switchToPlaylistSong`             | `(song: SongItem) => void`                           | 播放单曲：不在列表则加入，切换目标 ID，意图置为播放（不发起请求/不动 DOM，底层对账后自动加载）           |
| `removeFromPlaylist`               | `(id: number) => void`                               | 移除单曲；移除的是当前歌曲时自动接位（切到原下一首；列表空则停止并重置意图）                             |
| `clearPlaylist`                    | `() => void`                                         | 清空列表 + 清空当前歌曲 + 播放意图置为 false                                                             |
| `addToPlaylist`                    | `(songs: SongItem[]) => void`                        | 仅追加歌曲（按 id 去重，全部重复时不更新引用），不改变播放意图；无有效当前歌曲时自动选中第一首用于预加载 |
| `addSongsAndPlay`                  | `(songs: SongItem[]) => void`                        | 播放全部：合并进列表 + 当前播放目标设为传入列表第 1 首 + 意图置为播放                                    |
| `insertToPlaylist`                 | `(songs: SongItem[], index: number) => void`         | 在指定位置插入歌曲（按 id 去重，不改变当前播放歌曲；列表空时自动设第一首为当前）                         |
| `movePlaylistSong`                 | `(fromIndex: number, toIndex: number) => void`       | 拖拽排序原语：移动列表项位置，不改变当前播放歌曲                                                         |
| `replacePlaylist`                  | `(songs: SongItem[], keepCurrent?: boolean) => void` | 整体替换播放列表；`keepCurrent` 默认 true，尝试保留当前歌曲                                              |

设计要点（业务视角）：

- **调用时实时解析**：已注册则委托真实方法（挂载窗口调用也安全）；真未注册时 no-op（开发环境输出告警），适合 SSR / 播放器未挂载阶段；
- **不暴露底层 `play` / `pause` / `toggle`**（用带意图态同步的 `onPlay` / `onPause` / `onTogglePlay`）；
- **不含快照读写**：`getSnapshot` / `restoreSnapshot` 从 `useAudioPlayer` 返回值或 `AudioPlayer` 的 `onReady` 获取；
- **同 id 单实例**：一个 `audioId` 只应挂载一个播放器（重复挂载后注册覆盖先前，开发环境告警）。

## 说明

### 使用场景

1. **UI 订阅渲染**：播放列表（AudioPlayer/PlayList）、歌曲信息（AudioPlayer/SongInfo）直接订阅 `usePlayerStore(selector, audioId)` 渲染，与 Hook 返回值无关；
2. **真实播放状态**：播放按钮、进度条、缓冲展示订阅 `usePlayerPhysicalStore(selector, audioId)`；
3. **歌词联动**：[Lrc](../shared/components/Lrc/README.md) / [Yrc](../shared/components/Yrc/README.md) / [KaraokeLyric](../shared/components/KaraokeLyric/README.md) 的 `currentTimeMs` 通常由父组件订阅 `usePlaybackTimeStore` 后传入；
4. **全局控制**：任意组件用 `usePlayerActions(audioId)` 拿指定实例的全局操作（含兜底），无需层层传 props；
5. **多播放器**：不同 `audioId` 各自持有一套 player / physical / time store + 控制器 + 持久化数据；
6. **状态持久化**：播放列表 / 当前歌曲 / 播放模式 / 音量刷新恢复（页面恢复时不自动播放）。

### 注意事项

- **意图态与物理态不要混用**：UI 业务操作只写意图态（经 `usePlayerActions` 或 `useAudioPlayer` 返回值）；`playing` / `duration` / `isReady` / `buffering` 等物理态是音频事件驱动的**只读**状态，业务层直接改会造成对账混乱；
- **切歌 = 改 store 而非命令式调用**：`switchToPlaylistSong` / `removeFromPlaylist` / `addSongsAndPlay` 只更新状态，`useAudioPlayer` 的对账 effect 检测到 `currentPlayingSongId` 变化后自动加载与播放；
- **持久化字段有白名单**：只有 `playList` / `currentPlayingSongId` / `playMode` / `volume` 落盘；恢复数据会经过校验合并；每个 `audioId` 独立 key；
- **默认实例 id 为 `__default__`**：读取状态、取控制器时若播放器使用自定义 `audioId`，记得把 id 传进去，否则拿到的是另一个实例的数据；`AudioPlayer` 内部的 hooks 会自动读取 Context 中的 `audioId`。`audioId` 是自由格式的命名空间——按业务维度组装（账号 `user:${userId}:main`、页面 `page:home:mini`、语义名 `sidebar`），不同值即不同实例与持久化 key；
- **physical / time store 无持久化**：刷新页面后回到初始值（时间 0、物理态复位），由 `useAudioPlayer` 在播放时重新写入；
- **卸载会自动复位**：`useAudioPlayer` 卸载时复位 physical store 并清零 time store——播放器不在时，物理态回到初始值而不是残留「播放中」快照（音量在 player store 持久化，不受影响）；
- **派生 selector 带引用缓存**：`selectCurrentSong` / `selectBuffered*` 以输入引用为键做 memo，物理态高频写回时不再反复执行全列表 `find`。
