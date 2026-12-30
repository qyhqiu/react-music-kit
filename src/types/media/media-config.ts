import type { MediaEqConfig } from './media-eq';
import type { MediaEvent } from './media-events';
import type { MediaFadeConfig } from './media-fade';

/** 通用媒体层（audio/video 共用）的可配置项 —— 纯配置，无状态 */
export interface IMediaConfig extends MediaFadeConfig {
  src?: string;
  /**
   * 均衡器配置（三段 tone control：低音 / 中音 / 高音），不传即关闭。
   * 启用时在共享 Web Audio 链路插入滤波（需 CORS，同淡入淡出），未启用不建图。
   */
  eq?: MediaEqConfig;
  /**
   * 使用 Web Audio API AnalyserNode 的图谱（分析）功能，通常必须设置 crossOrigin 属性（通常为 anonymous）且资源服务器支持 CORS，否则分析器可能读不到数据，甚至会导致声音被静音
   */
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
  /** 是否自动播放（受浏览器策略限制，且会接管切源后的自动播放） */
  autoPlay?: boolean;
  loop?: boolean;
  volume?: number;
  muted?: boolean;
  playbackRate?: number;
  preservesPitch?: boolean;
  /**
   * 预加载策略，默认 "auto"。
   * 注意：autoPlay 为 true 时内部会自动把 "none" 提升为 "auto"，
   * 避免「禁用预加载 → canplay 不触发 → 首次自动播放静默失败」。
   */
  preload?: 'none' | 'metadata' | 'auto';
  onTimeUpdate?: (time: number) => void;
  /**
   * 底层媒体离散生命周期事件（唯一事件入口）：
   * - 含 `error` 事件（`{ type: 'error', code, message }`），错误统一走此处
   * - 高频 timeupdate / progress 不在此事件中，继续通过 onTimeUpdate / buffered 状态消费。
   */
  onMediaEvent?: (event: MediaEvent) => void;
}
