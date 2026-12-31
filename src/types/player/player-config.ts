import type { IAudioConfig } from '../audio';
import type { MediaEqConfig } from '../media/media-eq';
import type { FadeCurve } from '../media/media-fade';
import type { PlayModeConfig } from '../playMode';
import type { PlayUrlService, SongItem } from '../song';
import { PlayerEvent } from './player-events';
import { PlayerSnapshot, RestoreSnapshotOptions } from './player-snapshot';

export interface PreloadNextConfig {
  /** 是否启用下一首预加载（仅控制「主动预取」），默认 true；置 false 时 URL 缓存读写仍保留，切歌仍会复用缓存 */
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
}

/** 淡入淡出配置 */
export interface PlayerFadeConfig {
  /** 是否启用播放/暂停/切歌淡入淡出，默认 false */
  enabled?: boolean;
  /** 播放淡入时长（ms），默认 200 */
  fadeInDuration?: number;
  /** 暂停淡出时长（ms），默认 150 */
  fadeOutDuration?: number;
  /** 切歌淡出时长（ms），默认 80 */
  switchFadeOutDuration?: number;
  /**
   * 渐变曲线，默认 'linear'：
   * - 'linear'：线性插值（gain 匀速变化）
   * - 'equal-power'：等功率曲线（sin² 插值），听感更平滑（淡入快起缓收、淡出缓起快收）
   */
  curve?: FadeCurve;
}

/** 系统音频打断配置 */
export interface PlayerInterruptionConfig {
  /** 是否启用系统音频打断处理（来电 / 其他应用占用音频时暂停），默认 true */
  enabled?: boolean;
  /** 系统打断结束后是否自动恢复播放，默认 false */
  resumeOnInterruptionEnd?: boolean;
  /** 打断开始时回调（暂停并暂停意图之后） */
  onStart?: () => void;
  /** 打断结束时回调（resumed 表示是否已自动恢复播放） */
  onEnd?: (resumed: boolean) => void;
}
/** artwork 条目（兼容 MediaImage 结构） */
export interface ArtworkItem {
  src: string;
  sizes?: string;
  type?: string;
}

/** Media Session 配置 */
export interface PlayerMediaSessionConfig {
  /** 是否启用 Media Session（锁屏 / 通知栏 / 耳机线控控制），默认 false */
  enabled?: boolean;

  /**
   * 可选：自定义 artwork 列表。
   * 优先于内置的 URL 尺寸适配；返回空数组时仍会回退内置逻辑。
   */
  getArtwork?: (song: SongItem) => ArtworkItem[];
}

/** 网络恢复与取链重试配置 */
export interface PlayerNetworkConfig {
  /** 是否启用网络恢复（断网/源过期自动刷新续播），默认 true */
  enableNetworkRecovery?: boolean;
  /** 取链重试策略 */
  loadRetry?: {
    /** 失败后最大重试次数，默认 3 */
    maxRetries?: number;
    /** 首次重试延迟（毫秒），之后指数退避，默认 1000 */
    delayMs?: number;
  };
}

/** 屏幕唤醒锁配置 */
export interface PlayerWakeLockConfig {
  /** 是否启用屏幕唤醒锁（播放时申请，暂停/后台释放），默认 false */
  enabled?: boolean;
}

/** 播放历史入库阈值配置（达标才触发 'played' 事件，供 useHistory 等消费） */
export interface PlayerHistoryConfig {
  /**
   * 有效播放最小毫秒，默认 30000（30s）。
   * 与 `duration * minPlayRatio` 取较小值作为达标阈值。
   */
  minPlayMs?: number;
  /**
   * 有效播放最小比例（相对 duration），默认 0.3。
   * 与 `minPlayMs` 取较小值作为达标阈值。
   */
  minPlayRatio?: number;
}

/** 业务行为开关：与底层媒体配置（useMedia / useAudio）解耦，统一挂载在 `behaviors` 下 */
export interface IPlayerBehaviors {
  /** 淡入淡出 */
  fade?: PlayerFadeConfig;
  /** 均衡器（三段 tone control：低音 / 中音 / 高音；需 CORS，同淡入淡出） */
  eq?: MediaEqConfig;
  /** 系统音频打断 */
  interruption?: PlayerInterruptionConfig;
  /** Media Session */
  mediaSession?: PlayerMediaSessionConfig;
  /** 下一首预加载 */
  preloadNext?: PreloadNextConfig;
  /** 网络恢复与取链重试 */
  network?: PlayerNetworkConfig;
  /** 屏幕唤醒锁 */
  wakeLock?: PlayerWakeLockConfig;
  /** 播放历史入库阈值（达标才触发 'played' 事件） */
  history?: PlayerHistoryConfig;
}

/** onReady 快照操作就绪上下文（useAudioPlayer 挂载后回调转发，业务可长期持有） */
export interface PlayerReadyCtx {
  /** 播放器实例 id（多实例 / 通用回调场景区分用） */
  audioId: string;
  /** 导出播放状态快照（列表 / 当前歌 / 模式 / 进度 / 音量 / 倍速 / 洗牌） */
  getSnapshot: () => PlayerSnapshot;
  /**
   * 恢复快照（Partial 合并；恢复歌曲走正常加载流程）。
   * 恢复 = 更新 UI 状态 + 按播放器 autoPlay prop 决定是否续播
   * （与「seek 即播放」对齐）：`autoPlay: true` 尝试续播到快照位置
   * （被浏览器策略拦截时意图回退、进度仍恢复，触发 `autoPlayBlocked`
   * 业务事件）；`autoPlay: false`（默认）不续播、只更新 UI 状态。
   * opts.restoreTime（默认 true）控制是否恢复进度。
   */
  restoreSnapshot: (
    snapshot: Partial<PlayerSnapshot>,
    opts?: RestoreSnapshotOptions,
  ) => void;
}

/** 上层业务播放器的配置 = 底层配置（除 src / onMediaEvent）+ 业务配置（媒体相关参数透传底层，业务行为统一挂 `behaviors`，错误统一走 onEvent 的 error 事件） */
export interface IPlayerConfig extends Omit<
  IAudioConfig,
  'src' | 'onMediaEvent'
> {
  /** 获取播放地址的服务函数 */
  service: PlayUrlService;

  /** 业务行为开关（与底层媒体配置解耦） */
  behaviors?: IPlayerBehaviors;

  defaultPlayList?: SongItem[];
  /** 快进/快退时间间隔（秒），默认 15 */
  timeScale?: number;
  /** 播放器实例 ID，多实例隔离用；不传时复用 audioId 或默认实例 */
  audioId?: string;
  /**
   * 快照操作就绪回调（挂载后触发；audioId 变化重新触发）。
   * 供 <AudioPlayer> 等 UI 组件透传给上层业务使用。
   * 仅转发控制器，不含任何存储逻辑——存储/恢复时机由业务自行决定。
   */
  onReady?: (ctx: PlayerReadyCtx) => void;

  /** 最终加载失败回调 */
  onLoadError?: (song: SongItem, error: unknown, attempts: number) => void;

  /** 统一播放生命周期事件（埋点、统计、业务联动） */
  onEvent?: (event: PlayerEvent) => void;

  /** 快捷回调：内部同样会触发 onEvent */
  onPlay?: (song: SongItem | null) => void;
  onPause?: (song: SongItem | null) => void;
  onEnded?: (song: SongItem | null) => void;
  onSeek?: (time: number, song: SongItem | null) => void;
  onSongChange?: (song: SongItem | null, prevSong: SongItem | null) => void;
  onModeChange?: (mode: PlayModeConfig, prevMode: PlayModeConfig) => void;
}
