---
title: useAudioPlayer 业务播放器
order: 1
nav:
  title: Hooks
  order: 2
group:
  title: 业务层
  order: 2
mobile: false
---

# useAudioPlayer 业务播放器

## 何时使用

`useAudioPlayer` 是**业务层播放器 Hook**，基于底层 [`useAudio`](../useAudio/README.md) + Zustand store 编排而成。它把「播放列表、播放模式、播放地址解析、意图/物理态分离、全局控制、歌词时间」等音乐播放器业务逻辑打包为一个开箱即用的 Hook。

- 需要**播放列表、播放模式、异步播放地址解析、全局控制、高精度歌词时间**等完整播放器业务时，使用本 Hook；
- 只需要播放**单个音源**（无列表 / 无模式）时，使用底层 [`useAudio`](../useAudio/README.md) 或 [`Audio`](../../pc/components/Audio/README.md)；
- 需要**开箱即用的播放器 UI** 时，使用 [`AudioPlayer`](../../pc/components/AudioPlayer/README.md)（内部即调用本 Hook）。
- **职责边界**：`useAudio` 只管单个 `<audio>` 元素，`useAudioPlayer` 管「哪首歌、什么时候播、播完怎么办、状态写回 store」；
- **意图态 / 物理态分离**：用户意图（想播/想切歌）与音频物理状态（真实在播/时长）分两层存储，UI 用物理态渲染真实状态；
- **地址解析**：通过 `service(song, { signal })` 异步换取播放地址，内置竞态保护（快速切歌不会串歌）与请求取消（切歌 / 卸载 abort 进行中的取链请求）；
- **四个播放模式**：单曲循环 / 列表循环 / 顺序播放 / 随机播放（洗牌队列），播完自动接播；
- **多实例隔离**：通过 `audioId` 隔离 player store / physical store / time store / 控制器；不传时使用默认实例 `__default__`；
- **全局控制**：挂载时把命令操作注册到控制器 store（按 `audioId` 分键），任意组件可通过 [`usePlayerActions`](../player/hooks/usePlayerActions.ts)（含兜底）调用；
- **高精度时间**：播放中 rAF 把 `currentTime` 写入时间 store，供逐字歌词等高频消费方使用；
- **完整音频状态**：返回值包含底层 `useAudio` 的全部状态（`isReady` / `buffering` / `buffered` / `ended` / `isLive` / `seeking` / `muted` / `preservesPitch` 等，不含 `src` / `paused`），并整体写回 physical store（非持久化）。

## 代码演示

### 基础用法

传入播放地址服务 `service` 与初始播放列表 `defaultPlayList`，即可获得完整的播放控制能力。

<code src="./demo/basic.tsx"></code>

### 音效淡入淡出

<code src="./demo/fadeIn-fadeOut.tsx"></code>

### Preload Next：URL 预加载（缓存复用）

进度到达阈值后提前解析下一首播放地址并写入缓存，切歌时命中缓存跳过 `service` 请求；支持随机模式预测、超时 abort、弱网模拟：

<code src="./demo/preload-next.tsx"></code>

### 媒体资源预加载（`mediaPreload`）

URL 预取成功后的**可选增强**：`metadata` 用隐藏 audio 预加载元数据（任何服务端适用）；`range` 用 fetch Range 预取首段字节（需服务端支持 206，不支持时自动降级 metadata）；`none` 只缓存 URL。可用 performance resource entries 观察真实发起的媒体请求：

<code src="./demo/preload-media.tsx"></code>

### 多实例隔离（audioId）

不同 `audioId` 对应独立的 store、控制器与持久化数据，可同时挂载多个播放器互不干扰。

<code src="./demo/multi-instance.tsx"></code>

### 播放列表业务操作

`addToPlaylist`、`addSongsAndPlay`、`switchToPlaylistSong`、`removeFromPlaylist`、`clearPlaylist`、`insertToPlaylist`、`movePlaylistSong`、`replacePlaylist` 等操作与底层 store action 是同一批函数。

<code src="./demo/playlist-actions.tsx"></code>

### 配合 AudioVisualizer

返回的 `audioEl` 可直接交给 [`AudioVisualizer`](../../shared/components/AudioVisualizer/README.md) 做频谱可视化（跨域音频需 `crossOrigin="anonymous"` 且资源服务器支持 CORS）。

<code src="./demo/with-visualizer.tsx"></code>

### 配合 AudioPlayer 组件

[`AudioPlayer`](../../pc/components/AudioPlayer/README.md) 是 `useAudioPlayer` 的完整 UI 封装，不传 `children` 时渲染默认控制栏。

<code src="./demo/with-audio-player.tsx"></code>

### 播放生命周期事件（`onEvent` + 快捷回调）

`onEvent` 统一分发业务事件（适合埋点、统计、业务联动），同时提供 `onPlay` / `onPause` / `onEnded` / `onSeek` / `onSongChange` / `onModeChange` 快捷回调（内部同样会触发 `onEvent`）：

<code src="./demo/events.tsx"></code>

**事件一览（语义化）**：

| 事件                           | 触发时机                       | 说明                                                                                                                                                                                   |
| ------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `play` / `pause` / `ended`     | 状态驱动                       | 播放 / 暂停 / 结束                                                                                                                                                                     |
| `error`                        | 加载失败                       | 含 `code` + `category`（network/source/decode/aborted/unknown）+ `recoverable`（是否可重试/换源恢复）——业务按 `category` 分支即可，无需解析具体 code                                   |
| `seek`                         | 命令式                         | 业务主动 seek（含 `time`）                                                                                                                                                             |
| `songChange` / `modeChange`    | 状态驱动                       | 切歌 / 切播放模式                                                                                                                                                                      |
| `buffering` / `bufferingEnd`   | 底层 waiting / playing         | 缓冲开始 / 缓冲结束（真实出声）                                                                                                                                                        |
| `ready`                        | 底层 canplay                   | 首帧可播                                                                                                                                                                               |
| `seeking` / `seeked`           | 底层 seeking / seeked          | 开始 seek / seek 完成（含 `currentTime`）                                                                                                                                              |
| `rateChange` / `volumeChange`  | 底层 ratechange / volumechange | 倍速 / 音量静音变化                                                                                                                                                                    |
| `durationChange`               | 底层 durationchange            | 时长 / 直播状态变化                                                                                                                                                                    |
| `loading` / `retry` / `loaded` | 取链流程                       | 开始加载 / 重试 / 获取到 URL                                                                                                                                                           |
| `played`                       | 有效播放达标                   | 历史入库等（含 `playedMs` / `thresholdMs`）                                                                                                                                            |
| `autoPlayBlocked`              | 续播被浏览器拦截               | 播放器 `autoPlay: true` 时自动续播（含恢复快照）被浏览器自动播放策略拒绝无手势 play()（含 `song`；检测在 useMedia 底层）——意图已回退为暂停、进度已恢复，业务可提示用户「点击播放继续」 |
| `media`                        | 兜底                           | emptied / srcchange 等低频原始事件，业务一般无需解析                                                                                                                                   |

### 系统音频打断（`behaviors.interruption.enabled`）

来电 / 其他应用占用音频时自动暂停并暂停播放意图；`resumeOnInterruptionEnd` 开启时打断结束后自动恢复播放，并通过 `onStart` / `onEnd` 回调感知打断状态：

<code src="./demo/interruption.tsx"></code>

### 快照：进度记忆 / 恢复上次播放

`getSnapshot` / `restoreSnapshot` 提供原子读写；持久化（存储 key、介质、保存时机、账号隔离）全在业务侧——此处用 localStorage 演示：卸载时保存、挂载时恢复。**恢复快照 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播**（与「seek 即播放」对齐；`opts.restoreTime` 默认 true 控制进度）：`autoPlay: true` 尝试续播到快照位置、`autoPlay: false`（默认）不续播只更新 UI 状态。续播被浏览器自动播放策略拦截时：意图自动回退（UI 如实显示未播放）、进度仍恢复到快照位置，并触发 `autoPlayBlocked` 业务事件（经 `onEvent` 监听即可提示「点击播放继续」，restoreSnapshot 无额外回调）。**快照读写只从 `useAudioPlayer` 返回值（或 [`AudioPlayer` 的 `onReady`](../../pc/components/AudioPlayer/README.md)）获取，不在 `usePlayerActions` 控制器注册中暴露**：

<code src="./demo/snapshot.tsx"></code>

### service 与 AbortSignal（取链服务写法）

`service` 的第二参数 `options: { signal?: AbortSignal }` 用于**切歌 / 卸载时取消进行中的请求**（`useLoadSong` / `usePreloadNext` 内部创建 `AbortController` 并透传）。

**唯一硬约束：取消要 `throw`，不要 `return null`。**
kit 内部用 `isAbortError` 识别取消（兼容原生 `AbortError`、axios `CanceledError` / `ERR_CANCELED`），取消路径不重试、不报错、不停止播放；若把取消 catch 成 `return null`，会被当成「无播放地址」进入失败路径（停止播放 + `onLoadError`）。

**方式一：底层请求支持取消（fetch 等）——直接透传 signal**

```ts
const fetchUrl: PlayUrlService = async (song, options) => {
  if (!song?.id) return null;

  const res = await fetch(`/api/song/${song.id}/url`, {
    signal: options?.signal,
  });

  if (!res.ok) return null; // 真正无地址：return null（不重试，直接失败）

  const data = await res.json();
  return data?.url ?? null;
};
```

被取消时 `fetch` 抛 `AbortError`，不用处理，原样冒泡给 kit 即可。

**方式二：内部封装支持 `{ signal }`——透传即可，取消不要吞**

```ts
const fetchUrl: PlayUrlService = async (song, options) => {
  if (!song?.id) return null;

  try {
    // getSongPlayUrl 支持 { signal } 时直接透传
    const res = await getSongPlayUrl(song.id, { signal: options?.signal });

    if (typeof res === 'string') return res;

    const maybe = res as any;
    return maybe?.data?.url ?? maybe?.url ?? null;
  } catch (error) {
    // 取消：原样抛出，kit 的 isAbortError 会识别（不重试、不报错）。
    // 注意：不要 return null——会被当成「无播放地址」进入失败路径。
    if (options?.signal?.aborted) throw error;

    // 其他网络/接口错误按业务约定二选一：
    // - throw error：进入重试逻辑（默认 3 次、指数退避）
    // - return null：视为「无地址」，不重试，直接失败
    throw error;
  }
};
```

> 不需要手写 `error instanceof DOMException && error.name === 'AbortError'` 判断，也不需要把取消错误转成 `DOMException`——原样 `throw` 即可，axios / fetch / 自定义封装的取消形态 kit 都能识别。

**方式三：axios（v1.x / 0.22+ 原生支持 `signal`）**

```ts
import axios from 'axios';

const fetchUrl: PlayUrlService = async (song, options) => {
  if (!song?.id) return null;

  const res = await axios.get<{ url?: string }>(`/api/song/${song.id}/url`, {
    signal: options?.signal,
  });

  return res.data?.url ?? null;
};
```

axios 取消会抛 `CanceledError`（`code: 'ERR_CANCELED'`），**原样冒泡即可**，kit 会识别为取消。注意两点：

- 不要 `catch (e) { if (axios.isCancel(e)) return null; }` —— 取消被吞成 `null` 会走失败路径；
- `config.timeout` 触发的是 `ECONNABORTED`（不是取消），按普通网络错误处理（重试或 `return null`）。

若项目使用 axios < 0.22（仅 `CancelToken`），做一次桥接并在 `finally` 移除监听：

```ts
const fetchUrl: PlayUrlService = async (song, options) => {
  if (!song?.id) return null;

  const signal = options?.signal;
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const source = axios.CancelToken.source();
  const onAbort = () => source.cancel('Aborted');
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await axios.get(`/api/song/${song.id}/url`, {
      cancelToken: source.token,
    });
    return res.data?.url ?? null;
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
};
```

**方式四：底层 SDK 完全不支持取消——发起前检查 `aborted` 即可**

```ts
const fetchUrl: PlayUrlService = async (song, options) => {
  if (!song?.id) return null;

  if (options?.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const url = await getSongPlayUrl(song.id);

  // 请求期间被取消也没关系：loadSong 的 token 竞态校验会丢弃过期结果
  return url ?? null;
};
```

---

**小结**

| 场景                    | 写法                                          | 取消时                                   |
| ----------------------- | --------------------------------------------- | ---------------------------------------- |
| fetch / axios ≥ 0.22    | 透传 `options.signal`                         | 原样冒泡，不处理                         |
| 内部封装支持 signal     | 透传，取消 rethrow                            | 不要 `return null`                       |
| 老 axios（CancelToken） | 桥接 signal → cancelToken，`finally` 移除监听 | 原样冒泡                                 |
| SDK 不支持取消          | 前置检查 `signal.aborted`                     | 抛 `AbortError`（或交给 token 竞态丢弃） |

## API

### 入参（`IPlayerProps`）

`IPlayerProps` = `IPlayerConfig`，即底层 `IAudioConfig`（除 `src`）+ 业务配置：

| 属性                                                                          | 类型                                                                                           | 默认值          | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `service`                                                                     | `(song: SongItem, options?: { signal?: AbortSignal }) => Promise<string \| null \| undefined>` | **必填**        | 播放地址服务；第二参数 `signal` 用于切歌 / 卸载时取消请求（见下方「service 与 AbortSignal」）；返回 `null` / `undefined` 视为无地址（暂停并停止播放意图），抛异常按失败处理并进入重试                                                                                                                                                                                                                                                                                    |
| `audioId`                                                                     | `string`                                                                                       | `"__default__"` | 播放器实例 ID：隔离 player store / physical store / time store / 控制器；持久化 key 为 `player-store_${audioId}`                                                                                                                                                                                                                                                                                                                                                         |
| `defaultPlayList`                                                             | `SongItem[]`                                                                                   | `[]`            | 初始播放列表（**合并**进已有列表；无有效当前歌曲时由 `addToPlaylist` 内部选中第一首用于预加载，**不改变播放意图**）                                                                                                                                                                                                                                                                                                                                                      |
| `behaviors`                                                                   | `IPlayerBehaviors`                                                                             | `{}`            | 业务行为开关（与底层媒体配置解耦，按能力分组）：`fade`（淡入淡出，`curve` 支持 `linear` / `equal-power` 曲线；跨域音频需 CORS，不满足时自动降级为直接播放）/ `eq`（均衡器：三段快捷 / 任意频段 / 内置预设，需 CORS，未启用不建图）/ `interruption`（系统音频打断）/ `mediaSession`（锁屏 / 媒体键）/ `preloadNext`（下一首预加载）/ `network`（网络恢复与取链重试）/ `wakeLock`（屏幕唤醒锁）/ `history`（播放历史入库阈值，达标才触发 'played' 事件）（见下方类型定义） |
| `timeScale`                                                                   | `number`                                                                                       | `15`            | 快进 / 快退的时间间隔（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `h5`                                                                          | `boolean`                                                                                      | `false`         | 透传底层：`<audio>` 标签模式                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `crossOrigin`                                                                 | `"" \| "anonymous" \| "use-credentials"`                                                       | -               | 透传底层：跨域模式（频谱分析需 `anonymous` + 服务器 CORS）                                                                                                                                                                                                                                                                                                                                                                                                               |
| `autoPlay`                                                                    | `boolean`                                                                                      | `false`         | 透传底层：首次挂载自动播放（受浏览器策略限制）。本 Hook 不直接传 `src`，切歌自动播放由意图态决定；显式传 `true` 时主要影响底层 `preload` 提升规则（`preload="none"` 会被提升为 `"auto"`，见 [useAudio 文档](../useAudio/README.md)）。**同时决定 `restoreSnapshot` 是否续播**：true 尝试续播到快照位置（被浏览器拦截触发 `autoPlayBlocked` 事件），false（默认）只更新 UI 状态不续播                                                                                     |
| `preload`                                                                     | `"none" \| "metadata" \| "auto"`                                                               | `"auto"`        | 透传底层：预加载策略                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sourceType`                                                                  | `"auto" \| "native" \| "hls"`                                                                  | `"auto"`        | 透传底层：源类型策略（`auto` 按 `.m3u8` 自动选择 HLS 适配器）                                                                                                                                                                                                                                                                                                                                                                                                            |
| `sourceAdapter`                                                               | `SourceAdapter`                                                                                | -               | 透传底层：自定义源适配器（优先于 `sourceType`）                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `liveEdgeThreshold`                                                           | `number`                                                                                       | `5`             | 透传底层：距直播边缘多少秒内判定 `isAtLiveEdge`                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `muted`                                                                       | `boolean`                                                                                      | `false`         | 透传底层：初始静音（运行期以 store / 音频事件为准）                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `playbackRate`                                                                | `number`                                                                                       | `1`             | 透传底层：初始倍速                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `preservesPitch`                                                              | `boolean`                                                                                      | `true`          | 透传底层：变速时是否保持音调                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onTimeUpdate`                                                                | `(time: number) => void`                                                                       | -               | 透传底层：播放进度回调（秒）                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onEvent`                                                                     | `(event: PlayerEvent) => void`                                                                 | -               | 统一播放生命周期事件：`play` / `pause` / `ended` / `error`（含 `category` 分类与 `recoverable` 可恢复标记）/ `seek` / `songChange` / `modeChange` / `buffering` / `bufferingEnd` / `ready` / `seeking` / `seeked` / `rateChange` / `volumeChange` / `durationChange` / `played` / `autoPlayBlocked` / `media`（兜底，见「事件」章节；埋点 / 统计 / 业务联动；**错误统一通过 `error` 事件获取**）                                                                         |
| `onLoadError`                                                                 | `(song: SongItem, error: unknown, attempts: number) => void`                                   | -               | 取链最终失败回调（重试耗尽后触发）                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onReady`                                                                     | `(ctx) => void`                                                                                | -               | 快照操作就绪回调（挂载后触发；audioId 变化重新触发）：转发 `{ audioId, getSnapshot, restoreSnapshot }`——**快照读写的生命周期入口**（命令操作走 `usePlayerActions`，快照走 `onReady` 或本 Hook 返回值）；业务可长期持有收到的函数，持久化（存储/保存时机/账号隔离）自行实现                                                                                                                                                                                               |
| `onPlay` / `onPause` / `onEnded` / `onSeek` / `onSongChange` / `onModeChange` | 快捷回调                                                                                       | -               | 分别对应 `play` / `pause` / `ended` / `seek` / `songChange` / `modeChange` 事件，内部同样会触发 `onEvent`                                                                                                                                                                                                                                                                                                                                                                |
| `volume` / `loop`                                                             | -                                                                                              | -               | ⚠️ 当前被内部逻辑覆盖（音量以 store 为准、loop 由播放模式决定），见「说明」                                                                                                                                                                                                                                                                                                                                                                                              |

### 返回值：状态（`IPlayerState`）

`IPlayerState` = 底层 `IAudioState`（除 `src` / `paused`）+ 业务状态：

| 字段             | 类型                       | 说明                                              |
| ---------------- | -------------------------- | ------------------------------------------------- |
| `audioEl`        | `HTMLAudioElement \| null` | 原生元素（频谱可视化等）                          |
| `playing`        | `boolean`                  | **物理播放状态**（由音频事件驱动，UI 以此为准）   |
| `isReady`        | `boolean`                  | 音频已加载到可播放状态（canplay 之后）            |
| `currentTime`    | `number`                   | 当前进度（秒）                                    |
| `duration`       | `number`                   | 总时长（秒）                                      |
| `buffering`      | `boolean`                  | 是否正在缓冲等待数据                              |
| `buffered`       | `BufferedRange[]`          | 已缓冲区间列表                                    |
| `ended`          | `boolean`                  | 是否已播放完毕                                    |
| `isLive`         | `boolean`                  | 是否为直播流                                      |
| `seeking`        | `boolean`                  | 是否正在拖拽进度条                                |
| `volume`         | `number`                   | 当前音量（与 store 双向同步）                     |
| `muted`          | `boolean`                  | 是否静音                                          |
| `playbackRate`   | `number`                   | 当前倍速                                          |
| `preservesPitch` | `boolean`                  | 是否保持音调                                      |
| `playList`       | `SongItem[]`               | 当前播放列表（来自 store，已持久化）              |
| `currentSong`    | `SongItem \| null`         | 当前歌曲对象（由 `currentPlayingSongId` 派生）    |
| `playMode`       | `PlayMode`                 | 当前播放模式：`single \| loop \| order \| random` |

### 返回值：操作（`IPlayerActions`）

`IPlayerActions` 继承 `IPlaylistActions`（来自 [`player-state.ts`](../../types/player/player-state.ts)）并复用底层 `mute` / `unmute`：

| 方法                                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mute` / `unmute`                      | 底层透传：静音就是**纯粹的物理状态**，不经过意图层                                                                                                                                                                                                                                                                                                                                                                |
| `onPlay` / `onPause`                   | **带意图态同步**的播放 / 暂停封装（`onPlay` 空列表不播；不再暴露底层 `play` / `pause` / `toggle`）                                                                                                                                                                                                                                                                                                                |
| `playNext` / `playPrev`                | 上一首 / 下一首（300ms 节流；列表越界回绕）                                                                                                                                                                                                                                                                                                                                                                       |
| `onTogglePlay`                         | 播放 / 暂停切换（按**意图态**取反；空列表不响应）                                                                                                                                                                                                                                                                                                                                                                 |
| `onSwitchPlayMode`                     | 按 `single → loop → order → random` 循环切换模式，**返回切换后的模式**（`PlayMode`）                                                                                                                                                                                                                                                                                                                              |
| `onSeek(seconds)`                      | 跳到指定秒，并**确保播放**（经 `canPlay` 校验：没歌 / 底层无资源时拦截，防虚假意图）                                                                                                                                                                                                                                                                                                                              |
| `onSeekForward` / `onSeekBackward`     | 相对当前位置 ± `timeScale` 秒（快退钳制到 0）                                                                                                                                                                                                                                                                                                                                                                     |
| `onVolumeChange(v)`                    | 设置音量（0 ~ 1，经 `useVolumeSync` 同步写回 store 并持久化）                                                                                                                                                                                                                                                                                                                                                     |
| `onRateChange(rate)`                   | 设置倍速                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onToggleMute`                         | 静音 / 取消静音 / 切换                                                                                                                                                                                                                                                                                                                                                                                            |
| `switchToPlaylistSong(song)`           | 播放单曲：不在列表则加入，切换目标，意图置播放                                                                                                                                                                                                                                                                                                                                                                    |
| `removeFromPlaylist(id)`               | 移除单曲；移除当前歌曲时自动接位（列表空则停止）                                                                                                                                                                                                                                                                                                                                                                  |
| `clearPlaylist()`                      | 清空列表并停止播放                                                                                                                                                                                                                                                                                                                                                                                                |
| `addToPlaylist(songs)`                 | 合并追加歌曲（按 id 去重，引用不变不更新）                                                                                                                                                                                                                                                                                                                                                                        |
| `addSongsAndPlay(songs)`               | 合并列表并播放传入列表的第一首                                                                                                                                                                                                                                                                                                                                                                                    |
| `insertToPlaylist(songs, index)`       | **指定位置插入**（按 id 去重，忽略已存在；index 越界自动 clamp）；不改变播放意图；空列表自动设第一首为当前                                                                                                                                                                                                                                                                                                        |
| `movePlaylistSong(from, to)`           | **拖拽排序底层原语**：移动列表项位置，不改变当前播放歌曲（拖拽 UI 业务做，kit 给数据操作）                                                                                                                                                                                                                                                                                                                        |
| `replacePlaylist(songs, keepCurrent?)` | **整体替换**播放列表；`keepCurrent` 默认 true（当前歌曲在新列表则保留，否则回退第一首）；空列表停止并重置意图                                                                                                                                                                                                                                                                                                     |
| `getSnapshot()`                        | 导出播放状态快照（列表/歌曲/模式/进度/音量/静音/倍速/洗牌顺序），进度记忆与跨端同步用（持久化由业务负责）；                                                                                                                                                                                                                                                                                                       |
| `restoreSnapshot(snapshot, opts?)`     | 恢复快照（Partial 合并）：恢复歌曲走正常加载流程；**恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播**（对齐「seek 即播放」；`autoPlay: false` 默认不续播、只更新 UI）；`opts.restoreTime` 默认 true 控制进度。⚠️ `autoPlay: true` 续播被拦截（无手势，表现"不出声"——非 bug）时：意图自动回退为暂停（UI 如实显示未播放）、进度仍恢复到快照位置，并触发 `autoPlayBlocked` 业务事件（经 `onEvent` 监听） |

> 运行时还额外暴露 `ensurePlaying` / `switchByOffset`（类型定义之外，供内部与其他模块使用，不建议业务直接依赖）。

**播放列表操作说明**：这 8 个列表操作的订阅后透传自底层 store action，且**同时注册进控制器**——业务侧可以通过以下任一方式调用，**无需再直接依赖底层 store 方法**：

1. `useAudioPlayer` 的返回值（本 Hook 直接使用）；
2. `usePlayerActions(audioId)`（从 `react-music-kit/hooks` 导入；基于控制器注册中心，可在任意组件中调用，未注册时返回兜底 no-op）；
3. `AudioPlayer` 内置子组件（通过 `AudioPlayerContext` 自动解析 `audioId` 后调用 `usePlayerActions`）；
4. 底层 store action（内部实现，`getOrCreatePlayerStore(audioId).getState()`，业务层通常无需直接使用）。

**快照读写说明**：`getSnapshot` / `restoreSnapshot` 属于**生命周期能力**，与命令控制面分离——只从 `useAudioPlayer` 返回值（自定义播放器场景）或 `<AudioPlayer onReady>`（组件场景）获取，**不注册进控制器**（`usePlayerActions` 拿不到）；业务可长期持有收到的函数（内部走 ref 永远读最新实现）。

### 类型定义

```ts
import type {
  ArtworkItem,
  EqPresetName,
  IAudioActions,
  IAudioConfig,
  IAudioState,
  PlayerSnapshot,
  PlayMode,
  PlayUrlService,
  RestoreSnapshotOptions,
  SongItem,
} from 'react-music-kit';

// 以下类型均从 react-music-kit 导出
export type PlayUrlService = (
  song: SongItem,
  /** 切歌 / 卸载时被 abort，用于取消进行中的请求 */
  options?: { signal?: AbortSignal },
) => Promise<string | null | undefined>;

/** 业务行为开关：与底层媒体配置解耦，统一挂载在 behaviors 下（按能力分组） */
export interface IPlayerBehaviors {
  /** 淡入淡出 */
  fade?: {
    /** 是否启用，默认 false */
    enabled?: boolean;
    fadeInDuration?: number;
    fadeOutDuration?: number;
    switchFadeOutDuration?: number;
    /** 渐变曲线，默认 'linear'；'equal-power'（sin²）听感更平滑 */
    curve?: 'linear' | 'equal-power';
  };
  /** 均衡器：三段快捷 / 任意频段 / 内置预设（按优先级取一） */
  eq?: {
    /** 是否启用，默认 false */
    enabled?: boolean;
    /** 三段快捷：低音 / 中音 / 高音（dB） */
    bassGain?: number;
    midGain?: number;
    trebleGain?: number;
    /** 任意频段（参数式），优先于 preset 与三段快捷 */
    bands?: { frequency: number; gain: number; q?: number }[];
    /** 预设名：rock / pop / classical / jazz / vocal / bassBoost */
    preset?: EqPresetName;
  };
  /** 系统音频打断 */
  interruption?: {
    /** 是否启用，默认 true */
    enabled?: boolean;
    /** 打断结束后自动恢复播放，默认 false */
    resumeOnInterruptionEnd?: boolean;
    onStart?: () => void;
    onEnd?: (resumed: boolean) => void;
  };
  /** Media Session（锁屏 / 通知栏 / 耳机线控） */
  mediaSession?: {
    /** 是否启用，默认 false */
    enabled?: boolean;
    /** 可选：自定义 artwork 列表 */
    getArtwork?: (song: SongItem) => ArtworkItem[];
  };
  /** 下一首预加载 */
  preloadNext?: {
    /** 是否启用下一首预加载，默认 true */
    enabled?: boolean;
    /**
     * 触发进度比例（0~1），默认 0.8。
     * 当 duration * triggerRatio 到达时触发。
     */
    triggerRatio?: number;
    /**
     * 剩余秒数触发，默认 5s。
     * 当 duration - currentTime <= remainingSeconds 时触发。
     */
    remainingSeconds?: number;
    /**
     * 短音频（duration < shortDurationSeconds）使用更早的触发点，默认 15s 音频走 0.5。
     */
    shortDurationSeconds?: number;
    /**
     * URL 缓存 TTL（毫秒），默认 5 分钟。
     * <= 0 表示禁用 URL 缓存读写（此时预加载自动禁用）。
     */
    cacheTtlMs?: number;
    /** 单次取链超时（毫秒），默认 4000 */
    timeoutMs?: number;
    /** URL 缓存最多保留多少首，默认 3 */
    maxCacheSize?: number;

    /**
     * 拿到下一首 URL 后是否继续预取媒体数据：
     * - 'none'（默认）：只缓存 URL，不发媒体请求
     * - 'metadata'：隐藏 audio 只预加载元数据（Media 面板可见）
     * - 'range'：fetch Range 预取首段字节进 HTTP 缓存（Fetch/XHR 面板可见）
     */
    mediaPreload?: 'none' | 'metadata' | 'range';
    /** range 模式预取字节数，默认 256KB */
    mediaPreloadBytes?: number;
    /** 媒体预取超时（毫秒），默认 6000 */
    mediaPreloadTimeoutMs?: number;
    /** 省流/2G 下跳过媒体预取，默认 true */
    mediaPreloadRespectSaveData?: boolean;
  };
  /** 网络恢复与取链重试 */
  network?: {
    /** 是否启用网络恢复，默认 true */
    enableNetworkRecovery?: boolean;
    loadRetry?: { maxRetries?: number; delayMs?: number };
  };
  /** 屏幕唤醒锁 */
  wakeLock?: {
    /** 是否启用，默认 false */
    enabled?: boolean;
  };
  /** 播放历史入库阈值（达标才触发 'played' 事件） */
  history?: {
    /** 有效播放最小毫秒，默认 30000（30s，业界有效播放口径）；与 duration * minPlayRatio 取较小值 */
    minPlayMs?: number;
    /** 有效播放最小比例（相对 duration），默认 0.3；与 minPlayMs 取较小值 */
    minPlayRatio?: number;
  };
}

export interface IPlayerConfig extends Omit<IAudioConfig, 'src'> {
  /** 获取播放地址的服务函数 */
  service: PlayUrlService;
  /** 业务行为开关（与底层媒体配置解耦） */
  behaviors?: IPlayerBehaviors;
  defaultPlayList?: SongItem[];
  /** 快进 / 快退时间间隔（秒），默认 15 */
  timeScale?: number;
  /** 播放器实例 ID，多实例隔离用 */
  audioId?: string;
  /**
   * 快照操作就绪回调（挂载后触发；audioId 变化重新触发）。
   * 转发 { audioId, getSnapshot, restoreSnapshot }——快照读写入口，
   * 不含任何存储逻辑（存储/恢复时机由业务自行决定）。
   */
  onReady?: (ctx: {
    audioId: string;
    getSnapshot: () => PlayerSnapshot;
    /**
     * 恢复快照（Partial 合并；恢复歌曲走正常加载流程）。
     * 恢复 = 更新 UI 状态 + 按播放器 autoPlay prop 决定是否续播
     * （autoPlay: true 尝试续播到快照位置、被浏览器策略拦截时意图回退
     * 并触发 autoPlayBlocked 业务事件；false 默认只更新 UI 状态）。
     * opts.restoreTime（默认 true）控制是否恢复进度。
     */
    restoreSnapshot: (
      snapshot: Partial<PlayerSnapshot>,
      opts?: RestoreSnapshotOptions,
    ) => void;
  }) => void;
}

export interface IPlayerProps extends IPlayerConfig {}

export interface IPlayerState extends Omit<IAudioState, 'src' | 'paused'> {
  playList: SongItem[];
  currentSong: SongItem | null;
  playMode: PlayMode;
}

export interface IPlaylistActions {
  switchToPlaylistSong: (song: SongItem) => void;
  removeFromPlaylist: (id: number) => void;
  clearPlaylist: () => void;
  addToPlaylist: (songs: SongItem[]) => void;
  addSongsAndPlay: (songs: SongItem[]) => void;
  /** 在指定位置插入歌曲（按 id 去重，不改变当前播放歌曲；列表空时自动设第一首为当前） */
  insertToPlaylist: (songs: SongItem[], index: number) => void;
  /** 拖拽排序原语：移动列表项位置，不改变当前播放歌曲 */
  movePlaylistSong: (fromIndex: number, toIndex: number) => void;
  /** 整体替换播放列表；keepCurrent 默认 true，尝试保留当前歌曲 */
  replacePlaylist: (songs: SongItem[], keepCurrent?: boolean) => void;
}

export interface IPlayerActions
  extends IPlaylistActions, Pick<IAudioActions, 'mute' | 'unmute'> {
  playNext: () => void;
  playPrev: () => void;
  onSwitchPlayMode: () => void;
  onSeek: (seconds: number) => void;
  onSeekForward: () => void;
  onSeekBackward: () => void;
  onTogglePlay: () => void;
  onPlay: () => void;
  onPause: () => void;
  onVolumeChange: (volume: number) => void;
  onRateChange: (rate: number) => void;
  onToggleMute: () => void;
  mute: () => void;
  unmute: () => void;
}

export interface IPlayerReturnProps
  extends IPlayerState, IPlayerActions, IPlaylistActions {
  /**
   * 导出播放状态快照（进度记忆 / 跨端同步用；持久化由业务负责）。
   * 只从本 Hook 返回值 / onReady 获取，不在 usePlayerActions 中。
   */
  getSnapshot: () => PlayerSnapshot;
  /**
   * 恢复快照（Partial 合并；恢复歌曲走正常加载流程）。
   * 恢复 = 更新 UI 状态 + 按播放器 autoPlay prop 决定是否续播
   * （「seek 即播放」；false 默认不续播）；opts.restoreTime（默认 true）
   * 控制进度。⚠️ autoPlay: true 续播被浏览器策略拦截（无手势，非 bug）：
   * 意图自动回退为暂停、进度仍恢复，并触发 autoPlayBlocked 业务事件
   * （经 onEvent 监听，检测在 useMedia 底层，无额外回调）。
   */
  restoreSnapshot: (
    snapshot: Partial<PlayerSnapshot>,
    opts?: RestoreSnapshotOptions,
  ) => void;
}
```

> `useAudioPlayer` 从 `react-music-kit/hooks` 导入；以上类型从 `react-music-kit` 导入。

### 目录结构

| 文件                                                                 | 职责                                                                                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [index.ts](index.ts)                                                 | Hook 实现与导出：组装 refs / 按 audioId 获取 store / 订阅 / useAudio / 各 effect / 控制器注册 / 快照读写                                        |
| [actions/usePlayerActions.ts](actions/usePlayerActions.ts)           | 业务操作：切歌（300ms 节流）、切换模式、seek 封装、`onPlay` / `onPause`（意图同步封装）、`canPlay` 校验（没歌 / 无资源拦截，防虚假意图）        |
| [effects/useLoadSong.ts](effects/useLoadSong.ts)                     | 监听目标歌曲变化 → 调 `service` 取地址 → `setAudioSrc`（token 竞态保护；只有底层挂了 src 才清空，避免重复 emptied）                             |
| [effects/useIntentAlign.ts](effects/useIntentAlign.ts)               | 意图对账：音频就绪后把「播放 / 暂停意图」落为物理动作；切源中（`isSwitchingSrcRef`）绝不干预                                                    |
| [effects/useEndedHandler.ts](effects/useEndedHandler.ts)             | 播完事件 → 按播放模式推进下一首                                                                                                                 |
| [effects/useVolumeSync.ts](effects/useVolumeSync.ts)                 | store ↔ audio 音量双向同步（阈值防回环）                                                                                                        |
| [effects/useRafTimeSync.ts](effects/useRafTimeSync.ts)               | rAF 循环把 `currentTime` 高精度写入时间 store（按 audioId）                                                                                     |
| [effects/useBatchStateSync.ts](effects/useBatchStateSync.ts)         | 低频批量把 duration / playing / isReady 写回 physical store                                                                                     |
| [effects/useFullPhysicalSync.ts](effects/useFullPhysicalSync.ts)     | 把完整物理态（audioEl / buffering / buffered / ended / isLive / seeking / muted / preservesPitch / playbackRate）写回 physical store            |
| [effects/useWakeLock.ts](effects/useWakeLock.ts)                     | 播放期间申请屏幕唤醒锁（可选）                                                                                                                  |
| [effects/useMediaSession.ts](effects/useMediaSession.ts)             | 系统媒体会话（可选）：锁屏 / 媒体键控制、歌曲元数据、播放状态与进度同步                                                                         |
| [effects/useAudioInterruption.ts](effects/useAudioInterruption.ts)   | 系统音频打断处理（可选）：识别系统级暂停、暂停意图、打断结束自动恢复                                                                            |
| [effects/usePlayerEvents.ts](effects/usePlayerEvents.ts)             | 统一播放生命周期事件分发（状态驱动 + 命令式 + 底层媒体事件合并）                                                                                |
| [effects/usePlayedEvent.ts](effects/usePlayedEvent.ts)               | 有效播放判定 → emit played（behaviors.history 阈值可配，默认 30s / 0.3）                                                                        |
| [effects/useNetworkRecovery.ts](effects/useNetworkRecovery.ts)       | 网络恢复（可选）：断网/源过期自动刷新续播、错误重试（配合 behaviors.network.loadRetry）                                                         |
| [effects/usePreloadNext.ts](effects/usePreloadNext.ts)               | 下一首预加载（可选）：进度阈值触发、URL 缓存、媒体预取（metadata / range）                                                                      |
| [effects/preloadMedia.ts](effects/preloadMedia.ts)                   | 媒体资源预取：range 预取首段字节（服务端不支持时降级 metadata），省流 / 2G 跳过                                                                 |
| [effects/preloadCache.ts](effects/preloadCache.ts)                   | URL 预取缓存：LRU 容量淘汰 + TTL 过期（默认 5 分钟 / 3 首）                                                                                     |
| [effects/useResetOnEmpty.ts](effects/useResetOnEmpty.ts)             | 边界处理：列表被清空时重置底层倍速为 1（防止空列表选倍速后，新歌以异常倍速播放）                                                                |
| [effects/useDefaultPlayList.ts](effects/useDefaultPlayList.ts)       | 初始化默认播放列表（只调 `addToPlaylist`；首播目标由 store 的 `addToPlaylist` 内部处理：无有效当前歌曲时选中第一首用于预加载）                  |
| [effects/useControllerRegister.ts](effects/useControllerRegister.ts) | 用 Proxy 把最新命令操作方法按 audioId 注册到控制器 store（layout 阶段注册，早于业务挂载期调用）                                                 |
| [effects/useSnapshot.ts](effects/useSnapshot.ts)                     | 快照读写（`getSnapshot` / `restoreSnapshot`）+ 进度恢复（pendingResume → isReady 后 seek）+ `onReady` 回调转发；续播由播放器 autoPlay prop 决定 |
| [refs/useLoadRefs.ts](refs/useLoadRefs.ts)                           | 加载竞态 / 节流相关的 ref 集合（token、已加载 / 加载中歌曲 id、切歌时间戳）                                                                     |
| [constants.ts](constants.ts)                                         | 切歌节流窗口、音量同步容差                                                                                                                      |

## 说明

### 快照与进度记忆

- **原子读写**：`getSnapshot()` 导出列表/歌曲/模式/进度/时长/音量/静音/倍速/音调/洗牌顺序；`restoreSnapshot(snapshot, { restoreTime? })` Partial 合并恢复——恢复歌曲走正常加载流程（fade/切源/预加载自动），进度挂 `pendingResumeRef` 等 `isReady` 后自动 seek（网络慢也正确恢复，暂停态 seek 会手动同步时间 store 让进度条立即展示），随机模式可完整恢复洗牌顺序；
- **时长兜底**：快照含 `duration`（秒，有限值）——网络差、音频时长尚未读取时，恢复会把快照时长**预写入 physical store**（进度条缓冲比 / 时间展示立即可用），音频真实时长到达后自动覆盖；`preservesPitch` 随快照恢复（与音量/静音/倍速同类的用户偏好）；
- **续播由 `autoPlay` prop 决定**：`autoPlay: true` 时恢复快照尝试续播到快照位置（走 `ensurePlaying` 校验链：没歌不播 / 无资源拦截 / canPlay 校验）；`autoPlay: false`（默认）只更新 UI 状态不续播。续播被浏览器自动播放策略拦截（无手势）时：意图自动回退为暂停、进度仍恢复到快照位置，并触发 `autoPlayBlocked` 业务事件——检测在 useMedia 底层（`NotAllowedError` → 媒体事件），经 `onEvent` 监听即可提示「点击播放继续」；
- **两处入口**：`useAudioPlayer` 返回值（自定义播放器场景）与 `<AudioPlayer onReady>`（组件场景，挂载后回调转发 `{ audioId, getSnapshot, restoreSnapshot }`）——**不在 `usePlayerActions` 控制器注册中暴露**（快照读写属于生命周期能力，与命令控制面分离）；业务可长期持有收到的函数（内部走 ref 永远读最新实现）；
- **持久化边界**：存储 key、介质（localStorage/IndexedDB/服务端）、保存时机（卸载/定时/暂停时）、账号隔离全部由业务负责——kit 不内置任何快照持久化，跨端同步即「一端 getSnapshot → 序列化 → 另一端 restoreSnapshot」。

### 意图态 / 物理态分离

store 把状态分成两层（**两个 store**）：

- **意图态（Intent）**：用户「想」怎样 —— `isPlaying`、`playMode`、`currentPlayingSongId`、`playList`。UI 业务逻辑只写这一层，**store 内部绝不碰 `audio.play()`**；
- **物理态（Physical）**：音频「真实」怎样 —— `playing`、`duration`、`isReady`、`audioEl`、`buffering`、`buffered`、`ended`、`isLive`、`seeking`、`muted`、`preservesPitch`、`playbackRate`。由 `useAudioPlayer` 监听音频事件后单向写回，UI 展示真实状态以此为准。

意图态（含音量）持久化到 localStorage（播放列表 / 当前歌曲 / 播放模式 / 音量，刷新恢复但不自动播放）；每个 `audioId` 对应一份独立持久化数据（key `player-store_${audioId}`）。物理态随媒体事件高频变化，存放在独立的**非持久化** physical store，高频写回零落盘开销。

### 数据流

```text
UI 业务操作（点歌 / 切歌 / 暂停…）
   │ 只写意图态：setIsPlaying / setCurrentPlayingSongId / 切换 playMode…
   ▼
useAudioPlayer 监听意图态变化（每个 audioId 独立）
   ├─ useLoadSong   currentSong 变化 → service(song) 取地址 → setAudioSrc(url, 最新意图)
   ├─ useIntentAlign 音频就绪后把意图落为物理动作（play / pause）
   └─ useEndedHandler 物理 ended → 按播放模式推进（写回意图态）
   ▼
useAudio 驱动 <audio>
   │ 媒体事件（play / pause / timeupdate / …）
   ▼
物理态写回 store（physical store 非持久化，零落盘开销）
   ├─ useBatchStateSync  低频批量：duration / playing / isReady
   ├─ useFullPhysicalSync 完整物理态：audioEl / buffering / buffered / ended / isLive / seeking / muted / preservesPitch / playbackRate
   ├─ useRafTimeSync     高频：currentTime → 时间 store（歌词消费，按 audioId）
   └─ useVolumeSync      音量双向同步（audio → player store 的 setVolume，触发持久化）
   ▼
UI 订阅 store 渲染（真实播放状态、进度条、歌词滚动）
```

### 涉及的四个 store

| Store                                                                            | 内容                                  | 特点                                                            |
| -------------------------------------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| player store（[`store/player/core.ts`](../../store/player/core.ts)）             | 意图态 + 音量 + 播放列表操作          | `persist` 持久化，按 `audioId` 分实例，校验恢复数据，节流落盘   |
| physical store（[`store/physical/core.ts`](../../store/physical/core.ts)）       | 完整物理态（真实在播 / 时长 / 缓冲…） | **不持久化**，与 time store 同构，高频写回零落盘开销            |
| time store（[`store/time/core.ts`](../../store/time/core.ts)）                   | `currentTimeMs` 高精度时间            | 不持久化，按 `audioId` 分实例，rAF 高频写入（毫秒，供逐字歌词） |
| controller store（[`store/controller/core.ts`](../../store/controller/core.ts)） | 当前注册的播放器控制器（按 id 分键）  | 全局控制入口，`register(id, controller)` / 卸载自动注销         |

> store 层的订阅 hooks 位于 `src/hooks/player`（`usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` / `usePlayerActions`），选择器与状态类型从 `src/store` 导出，详见 [Store 状态管理](../../store/README.md)。

### 多实例（audioId）

- `getOrCreatePlayerStore(audioId)` / `getOrCreatePlayerPhysicalStore(audioId)` / `getOrCreatePlaybackTimeStore(audioId)` 均为**按 id 缓存**的工厂，不同 `audioId` 完全隔离；
- 控制器注册表以 `audioId` 为键，`usePlayerActions(audioId)` 取对应实例的操作；
- 组件内读取状态时同样需要带上 `audioId`：`usePlayerStore(selector, audioId)` / `usePlayerPhysicalStore(selector, audioId)` / `usePlaybackTimeStore(selector, audioId)`；
- 相同 `audioId` 挂载多个 `useAudioPlayer` 会共享状态，且后挂载的控制器注册会覆盖先前的（开发环境会告警，应避免）。

### 核心流程

#### 1. 播歌全链路（点一首歌）

```text
switchToPlaylistSong(song)               ← UI 调列表操作（useAudioPlayer 返回值 / usePlayerActions / store action）
  → store 更新 currentPlayingSongId / isPlaying
  → useLoadSong 对账 effect 发现目标 ≠ 已加载歌曲
     → loadingSongIdRef 标记（防重复请求）+ token++（防竞态）
     → 仅当底层真正挂载了 src 才 pause() + setAudioSrc("")
       （快速连续切歌时跳过重复清空，避免反复触发 emptied 事件）
     → url = await service(song)         ← 异步取地址
     → token 校验通过 → loadedSongIdRef = song.id
     → setAudioSrc(url, 最新意图)        ← 换源（底层切歌机制见 useAudio 文档）
  → canplay → isReady → useIntentAlign：意图是播放 → play()
    （切源自动播放期间 isSwitchingSrcRef 拦截，对账绝不干预）
  → 音频事件 → useBatchStateSync / useFullPhysicalSync 把物理态写回 physical store → UI 渲染「真实在播」
```

- **竞态保护**：每次取地址 `token++`，旧请求返回后 token 不匹配直接丢弃；卸载后同样丢弃；
- **重复请求拦截**：目标歌曲正在加载中（`loadingSongIdRef`）不重复发起；已加载（`loadedSongIdRef`）不重复加载；
- **无地址 / 异常**：`service` 返回 `null` / `undefined` 或抛异常时暂停音频并把播放意图置为 `false`；
- **列表清空**：`playList` 为空时重置全部加载标记并清空音源。

#### 2. 切歌（上一首 / 下一首）

- **300ms 节流**：用户连点按键只生效一次（与「自然播完自动切歌」的节流各自独立计时）；
- 定位基准为 `currentPlayingSongId ?? loadedSongIdRef`，列表按 offset 回绕取下一首；
- **列表只有一首歌时**：直接 `seek(0) + play()` 从头重播；
- 正常情况下**只写意图**（`setCurrentPlayingSongId`），后续加载由播歌链路自动接管 —— 与底层「命令式切源」解耦；
- 快速连切时 `useLoadSong` 用 `loadingSongIdRef` 去重、用 token 丢弃过期请求，旧请求不会串歌。

#### 3. 播放结束与播放模式（[useEndedHandler.ts](effects/useEndedHandler.ts)）

| 模式              | 播完行为                                                                                           | 实现                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `single` 单曲循环 | 自动从头循环                                                                                       | 音频层 `loop = true`（`ended` 事件根本不会触发）                                |
| `loop` 列表循环   | 接下一首，末首回到第一首                                                                           | `(index + 1) % length`                                                          |
| `order` 顺序播放  | 接下一首；**最后一首播完停止**（意图置为暂停）                                                     | 末首直接 `pause() + setIsPlaying(false)`                                        |
| `random` 随机播放 | 洗牌队列推进下一首（**一轮内每首歌各播一次、不重复**；单曲列表则重播；轮末自动重新洗牌开启新一轮） | `nextShuffleSongId` 沿 `shuffleOrder` 前进；轮末 `buildNextRoundOrder` 重新洗牌 |

防御性处理：切歌节流窗口内的延迟 `ended` 事件被忽略；意图已切走（`currentPlayingSongId ≠ 已加载歌曲`）的过期 `ended` 事件被忽略。

#### 4. 意图对账（[useIntentAlign.ts](effects/useIntentAlign.ts)）

音频就绪且当前歌曲加载完毕后，检查意图与物理状态是否一致：**想播但物理暂停 → `play()`；想停但物理在播 → `pause()`**。有加载请求在途时不干预，避免打断换源。**核心拦截：底层正在切源并等待自动播放时（`isSwitchingSrcRef.current === true`，来自 `useAudio` 的 `internalRefs`），对账绝不干预**——直到 `el.play()` 彻底落定后才恢复对账，防止「切歌自动播放」与「意图对账」并发打架。

#### 5. 音量双向同步（[useVolumeSync.ts](effects/useVolumeSync.ts)）

- `store → audio`：store 音量变化（差值超过 `VOLUME_EPSILON`，即 `1e-3`）→ 调底层 `setVolume`，并用 `isSyncingFromStoreRef` 标志位加锁，防止反向回写；
- `audio → store`：音频音量变化 → `setStoreVolume`（player store 的 `setVolume`）写回并持久化（音量属用户设置，不在 physical store）；
- 两个方向都有阈值容差，避免互相触发形成回环。

#### 6. 高精度时间（[useRafTimeSync.ts](effects/useRafTimeSync.ts)）

播放中 rAF 循环把 `audioEl.currentTime` 写入**对应 audioId** 的时间 store（秒 → 毫秒），供 [Lrc](../../shared/components/Lrc/index.tsx) / [Yrc](../../shared/components/Yrc/index.tsx) 逐字歌词等高频消费方使用；暂停时强制同步一次最终位置。

**切歌重置**：`useAudioPlayer` 监听 `currentSong?.id` 变化，切歌时强制调用时间 store 的 `reset()` 归零——防止旧歌的残留毫秒值在新歌加载初期（rAF 尚未启动、`playing` 尚未变 true 的空窗期）被歌词组件消费，出现「新歌开头闪现旧歌进度」的问题。

#### 7. 屏幕唤醒锁（[useWakeLock.ts](effects/useWakeLock.ts)）

`behaviors.wakeLock.enabled` 开启且播放中、页面可见时申请 `navigator.wakeLock.request("screen")`；页面重新可见自动补申请；暂停 / 卸载时释放。仅 HTTPS/localhost 安全上下文生效。

#### 8. 控制器注册与全局操作（[useControllerRegister.ts](effects/useControllerRegister.ts)）

挂载时把命令操作方法通过 **Proxy** 按 `audioId` 注册到控制器 store —— 外部拿到的是稳定引用，但每次调用都会转发到**最新**的方法闭包；卸载自动注销（带本次注册的 proxy 做引用校验，不会误删后挂载实例的新注册）。注册在 **layout 阶段**完成（早于业务挂载期的 passive effect 调用）；兜底 `usePlayerActions` 为**调用时实时解析**（已注册则委托真实方法，挂载窗口调用安全）。注册的方法包含：`playNext` / `playPrev` / `onTogglePlay` / `onPlay` / `onPause` / `onSwitchPlayMode` / `onSeek` 系列 / `onVolumeChange` / `onRateChange` / `onToggleMute` / `mute` / `unmute` + 8 个列表操作（**不含** `getSnapshot` / `restoreSnapshot`——快照读写从 `useAudioPlayer` 返回值或 `AudioPlayer` 的 `onReady` 获取）。业务侧配套 [`usePlayerActions(audioId)`](../player/hooks/usePlayerActions.ts) 取用，`useAudioPlayer` 未挂载时返回**兜底空方法**（不会报错，开发环境对被吞掉的调用输出警告）。

#### 9. 空列表边界处理（[useResetOnEmpty.ts](effects/useResetOnEmpty.ts)）

当播放列表被清空时，自动把底层物理态倍速重置为 `1`——防止「空列表时选了倍速，随后新添加的歌曲以异常倍速播放」。

#### 10. 系统媒体会话（[useMediaSession.ts](effects/useMediaSession.ts)，`behaviors.mediaSession.enabled`）

开启后接入 **MediaSession API**，实现锁屏 / 耳机线控 / 系统媒体键的播放控制与系统通知展示：

- **元数据**：切歌时把歌名 / 歌手 / 专辑 / 封面写入 `navigator.mediaSession.metadata`；封面默认取 `album.picUrl`（回退 `artist.img1v1Url`），按后缀推断 MIME，并自动生成 96~512 多尺寸变体（支持网易云 / QQ 音乐 / Apple Music 尺寸规则，未知平台保留原图声明多尺寸）；业务可通过 `behaviors.mediaSession.getArtwork(song)` 自定义封面列表（优先于内置逻辑，抛错时回退内置）；
- **操作映射**：`play` / `pause` → 带意图态同步的 `onPlay` / `onPause`；`stop` → 暂停 + 回到开头 + 同步意图为暂停（未实现时回退 `onPause`）；`previoustrack` / `nexttrack` → `playPrev` / `playNext`；`seekto` → **底层 `seek`**（有意不用会 ensurePlaying 的业务 `onSeek`，避免锁屏拖进度改变播放 / 暂停意图），`fastSeek` 时由底层 `fastSeek` 接管；`seekforward` / `seekbackward` 优先使用系统 `seekOffset`，无偏移时回退业务默认步长；
- **播放状态**：`playbackState` 随「是否暂停 / 有无歌曲」同步（无歌曲为 `none`）；
- **进度**：`setPositionState` 以**整秒变化**触发（避免高频调用），包含 `duration` / `playbackRate` / `position`；直播流（`isLive`）不设置进度；
- **健壮性**：action handler 通过 ref 只绑定一次（避免切歌重绑）；不支持 MediaSession 的环境静默降级，同一 action 不支持时只告警一次；卸载时清空元数据与播放状态。

#### 11. 系统音频打断（[useAudioInterruption.ts](effects/useAudioInterruption.ts)，`behaviors.interruption.enabled`）

检测来电 / 其他应用占用音频导致的系统级暂停，与业务暂停解耦：

- **识别打断**：`pause` 事件触发且意图仍为播放、且不属于「媒体错误 / 切源中 / 换歌中 / 网络恢复重载中」时，判定为系统打断——立即暂停播放意图（`setIsPlaying(false)`）并触发 `onStart`；
- **打断期间不自动对齐**：打断标记（`interruptedRef`）会传给 [`useIntentAlign`](effects/useIntentAlign.ts)，期间意图对账跳过，避免「意图播放 → 物理暂停」的循环拉扯；
- **打断结束**：浏览器自动续播（`play` 事件）时清除打断标记；`behaviors.interruption.resumeOnInterruptionEnd` 为 `true` 且打断前正在播放时，在页面重新可见 / 窗口重新聚焦时尝试恢复播放（800ms 兜底校验，恢复失败回退为暂停），并触发 `onEnd(resumed)`；
- 不满足恢复条件时保持暂停，由用户手动继续。

#### 12. 播放生命周期事件（[usePlayerEvents.ts](effects/usePlayerEvents.ts)）

统一事件分发层，业务埋点 / 统计 / 联动只需订阅一处：

- **状态驱动**：`play` / `pause` / `ended` / `songChange` / `modeChange` 由 React 状态变化生成（保证与 UI 展示一致，不重复触发）；
- **命令式**：`seek` / `error` 由内部动作显式 `emit`（如拖动进度条、加载失败）；
- **底层媒体事件**：底层全部离散事件（不含高频 `timeupdate` / `progress`）统一合并进 `onEvent`——`error` 映射为上层 `error` 事件，`autoPlayBlocked` 映射为上层 `autoPlayBlocked` 事件，其余包装为 `{ type: 'media', event }`（**不单独暴露 `onMediaEvent`**，避免 API 冗余）；
- **快捷回调**：`onPlay` / `onPause` / `onEnded` / `onSeek` / `onSongChange` / `onModeChange` 是 `onEvent` 的语法糖，内部同样会触发 `onEvent`。

#### 13. 下一首预加载（[usePreloadNext.ts](effects/usePreloadNext.ts)，`behaviors.preloadNext`）

当前曲进度到达阈值（`triggerRatio` 0.8 或剩余 `remainingSeconds` 5s，短音频提前触发）后，提前解析下一首播放地址。**URL 预取是基础（始终执行），媒体预取是拿到 URL 之后的可选增强（`mediaPreload` 控制）——两者属于同一个特性，不需要单独配置开关**：

- **URL 预取**：`service` 结果按 songId 写入 LRU 缓存（默认 TTL 5 分钟、容量 3 首）；切歌时 [useLoadSong](effects/useLoadSong.ts) 命中缓存直接复用，跳过 `service` 请求；进行中的预取请求切歌时同样复用（去重）；
- **媒体预取（可选）**：`mediaPreload` 默认 `none`（只缓存 URL）；`metadata` 用隐藏 `<audio>` 预加载元数据（任何服务端适用）；`range` 用 `fetch Range` 预取首段字节进 HTTP 缓存（需服务端支持 206 + `Content-Range` + `Accept-Ranges: bytes`，**不支持时自动降级为 metadata 方式**）；省流模式 / 2G 网络自动跳过；
- **缓存与错误恢复**：预取全程静默失败不影响播放；单次取链超时（默认 4s）强制落定，不阻塞 `promiseMap`；单曲循环不预取，随机模式按 shuffle 队列取下一首；`cacheTtlMs <= 0` 时 URL 缓存与预加载整体禁用；**网络类错误（`MEDIA_ERR_NETWORK`）不会清缓存**——离线时缓存 URL 是唯一可用的取链来源，保留缓存才能让「断网 → 恢复联网 → 自动续播」链路走通（仅 URL 本身坏掉，即 `MEDIA_ERR_SRC_NOT_SUPPORTED` / `MEDIA_ERR_DECODE`，才清理缓存）。

**开关语义（两个开关各管一层，注意区分）**：

| 配置                                      | 语义                                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `preloadNext.enabled: false`              | 只关闭**主动预取**——进度到阈值不再后台取链；**URL 缓存保留**，切歌时仍会复用已缓存的 URL              |
| `preloadNext.cacheTtlMs <= 0`（如 `0`）   | **彻底禁用 URL 缓存读写**——不复用旧 URL、每次切歌都重新走 `service`；预加载依赖缓存，**随之自动禁用** |
| 组合：`enabled: false` + `cacheTtlMs > 0` | 不主动预取、但切歌仍复用缓存（适合只想省后台流量、又需要缓存兜底的场景）                              |

### 使用场景

1. **自定义播放器 UI**：在业务组件内直接调用 `useAudioPlayer`，自取自用状态与操作——简单直接，适合完全自定义 UI。
2. **开箱即用的业务播放器 UI**：[`AudioPlayer`](../../pc/components/AudioPlayer/README.md) 内部调用本 Hook，并提供完整控制栏与子组件。
3. **全局控制**：在应用某处挂载使用某个 `audioId` 的播放器（或直接 `useAudioPlayer`），任意子组件用 `usePlayerActions(audioId)` 拿全局命令操作（含兜底）。
4. **歌词联动**：[Lrc](../../shared/components/Lrc/README.md) / [Yrc](../../shared/components/Yrc/README.md) / [KaraokeLyric](../../shared/components/KaraokeLyric/README.md) 播放进度由外部从时间 store 订阅后传入。
5. **store 驱动 UI**：播放列表弹层、歌曲信息等组件直接订阅 `usePlayerStore(selector, audioId)` 渲染，与 Hook 返回值无关。
6. **多播放器**：不同 `audioId` 的主播放器 / 迷你播放器可共存，互不干扰。
7. **进度记忆 / 恢复上次播放**：`getSnapshot` / `restoreSnapshot`（返回值或 `onReady`）原子读写，持久化由业务负责——卸载保存、挂载恢复，`autoPlay` prop 决定恢复后是否续播。

### 注意事项

- **多实例通过 `audioId` 隔离**：同一 `audioId` 对应同一套 store / 控制器 / 持久化数据，**同一 id 只应挂载一个 `useAudioPlayer`**；不同 id 可以共存。默认 id 为 `"__default__"`。
- **事件处理**：业务事件统一通过 `onEvent`（错误走 `error` 事件、续播被拦截走 `autoPlayBlocked` 事件）+ 快捷回调获取；底层进度用 `onTimeUpdate(time)` 回调，原生媒体事件可从物理 store 取 `audioEl` 自行 `addEventListener`（记得在清理函数中解绑）；状态变化通过返回值或 `usePlayerStore` / `usePlayerPhysicalStore` / `usePlaybackTimeStore` 订阅。
- **`service` 的返回约定**：返回 `null` / `undefined` 表示「无播放地址」→ 自动暂停并停止播放意图；抛异常同样按失败处理（暂停 + 停止意图）。
- **启用淡入淡出 / 频谱时统一 CORS**：淡入淡出基于 Web Audio `MediaElementAudioSourceNode`：跨域音频必须设置 `crossOrigin="anonymous"`（或 `"use-credentials"`）且服务端返回 CORS 头，否则浏览器会输出静音；不满足条件时代码会**自动降级为直接 play / pause（无淡入淡出）**，已建图后切到不支持 CORS 的跨域源时，useMedia / useAudioPlayer 会自动重建媒体元素降级（新元素不建图走原生输出：无淡入淡出 / 频谱但不会静音，播放进度与播放状态自动迁移）；若业务自行直接操作媒体元素（绕过切源流程），则仍需保证所有音频源统一同源或满足 CORS。
- **错误统一走 `onEvent` 的 `error` 事件**：音频出错时内部处理**始终先执行**（打印错误 + 暂停音频 + 暂停意图；可恢复错误且开启 `behaviors.network.enableNetworkRecovery` 时保持意图续播），随后触发 `onEvent({ type: "error", code, message, song })`；取链最终失败走 `onLoadError`。
- **`autoPlay` 默认 false（与底层 `useAudio` 一致）**：本 Hook 不直接传 `src`，切歌后的自动播放由「意图态」决定（`useLoadSong` 换源时传最新意图）；显式传 `autoPlay: true` 时主要影响底层 `preload` 提升规则（`preload="none"` 会被提升为 `"auto"`），且整体受浏览器自动播放策略限制；**同时决定 `restoreSnapshot` 是否续播**（true 尝试续播到快照位置，被浏览器拦截时触发 `autoPlayBlocked` 事件、意图回退；false 只更新 UI 状态）。
- **初始音量以 store 为准**：首次音量取持久化 store 中的值（无则 `0.3`），传入的 `volume` prop 会被覆盖；运行期音量也以 store 为权威（双向同步）。
- **`loop` prop 被播放模式覆盖**：音频层 `loop` 恒等于 `playMode === "single"`，传入的 `loop` 不生效。
- **`onSeek` 会确保播放**：拖动进度条后即使原处于暂停态也会开始播放（`ensurePlaying` 内含 `canPlay` 校验：没歌 / 底层无资源时拦截，防止虚假意图）；快进快退用 `onSeekForward` / `onSeekBackward`。歌词组件 `onSeek` 已统一**秒口径**，可直接透传本 Hook 的 `onSeek`。
- **切歌节流 300ms**：连点「上一首 / 下一首」会被节流（[constants.ts](constants.ts) 可调）。
- **控制器按 id 分键**：`usePlayerActions(audioId)` 取指定实例的命令操作；未注册时返回 no-op 兜底（开发环境下对被吞掉的调用输出警告）。**快照读写不在控制器中**——从 `useAudioPlayer` 返回值或 `AudioPlayer` 的 `onReady` 获取。
- **卸载自动复位物理态**：卸载时复位 physical store（`reset()`）并清零时间 store——不再残留死 `audioEl` 引用与「假播放中」快照；音量在 player store（持久化的用户设置），卸载不清零；同 id 重新挂载时物理态从初始值开始。
- **`defaultPlayList` 不再强制指定首播**：只把列表合并进 store；「无有效当前歌曲时选中第一首」的逻辑在 store 的 `addToPlaylist` 内部（用于底层预加载，**不改变播放意图**）——持久化恢复、同 id 重新挂载时原播放位置都会被保留。
- **不再暴露底层 `play` / `pause` / `toggle`**：使用带意图态同步的 `onPlay` / `onPause` / `onTogglePlay`（`onPlay` 空列表不播）；静音用 `mute` / `unmute`（纯物理状态，不经过意图层）。
- **`audioId` 动态变化会重置加载状态**：切换 `audioId` 时内部清空已加载 / 加载中标记与节流时间戳，旧实例状态不会带入新实例（但 `audioEl` 元素本身不重建，换 id 后由对账 effect 自动换歌）。
- **切歌会强制重置高精度时间**：`currentSong?.id` 变化时立即调用时间 store 的 `reset()` 归零，歌词 / 进度条等高频消费方不会读到旧歌残留的毫秒值。
- **同 id 重复挂载有开发警告**：同一 `audioId` 挂载多个实例时，后挂载的会覆盖控制器注册，开发环境下会 `console.warn` 提示。
- **`behaviors.mediaSession.enabled` 依赖浏览器支持**：仅支持 MediaSession API 的浏览器生效（不支持时静默降级）；锁屏进度需要有效 `duration`，直播流不展示进度；锁屏拖进度走底层 `seek`（不改变播放 / 暂停意图）。
- **系统音频打断默认开启**：`behaviors.interruption.enabled` 默认 `true`——来电 / 其他应用占用音频时自动暂停并暂停意图；`resumeOnInterruptionEnd` 默认 `false`（打断结束后保持暂停，由用户手动继续），需要自动恢复时显式开启。
- **断网自动恢复（`behaviors.network.enableNetworkRecovery` 默认开启）**：断网前正在播放时，恢复联网后自动续播（断网期间意图因重试失败被暂停也会恢复；断网前手动暂停的不恢复）；网络类错误不清预加载缓存，缓存 URL 会被复用以加速恢复。
- **快照恢复的续播语义**：`restoreSnapshot` 恢复 = 更新 UI 状态 + 按 `autoPlay` prop 决定续播；续播被浏览器自动播放策略拦截（无手势）时意图自动回退、进度仍恢复（进度条展示快照时间），经 `onEvent` 的 `autoPlayBlocked` 事件提示业务——**不是 kit 的 bug**，业务提示用户点击播放即可。
- **与 `useAudio` 的分工**：只做单音频播放（无列表 / 无模式）用底层 Hook（或 [`Audio`](../../pc/components/Audio/README.md) UI）；涉及列表、模式、地址解析、全局控制时用本 Hook（或 [`AudioPlayer`](../../pc/components/AudioPlayer/README.md)）。
