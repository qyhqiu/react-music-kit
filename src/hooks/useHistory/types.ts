import type {
  HistoryConfig,
  HistorySongSnapshot,
  HistoryStorage,
  PlayHistoryRecord,
  RecentPlayItem,
} from '../../store/history/types';

export type {
  HistorySongSnapshot,
  HistoryStorage,
  PlayHistoryRecord,
  RecentPlayItem,
} from '../../store/history/types';

export interface UseHistoryOptions extends HistoryConfig {
  /**
   * 账号命名空间（一般直接传 userId）。
   * 切换后：旧实例自动卸载（flush + 取消订阅），新实例按新 storageKey 重新 hydrate；
   * 传 null（未登录）：返回空数据 + noop 操作，并卸载当前实例。
   */
  namespace: string | null;
  /** 平台存储适配（Web localStorage / 小程序 wx / RN AsyncStorage）；不传则纯内存 */
  storage?: HistoryStorage;
  /**
   * 持久化 key，业务按账号拼：`app:history:${userId}`；缺省 `music-kit:play-history:${namespace}`。
   * 实例按 `namespace + storageKey` 隔离：同一账号下不同 storageKey（不同数据源）
   * 相互独立；同一 `namespace + storageKey` 的多个组件共享同一实例。
   */
  storageKey?: string;
  /** 写回 debounce（ms），默认 500 */
  debounceMs?: number;
  /** 最近播放（去重视图）返回条数，默认 100 */
  recentLimit?: number;
}

export interface UseHistoryReturn {
  /** 完整播放流水（新 → 旧） */
  records: PlayHistoryRecord[];
  /** 最近播放视图（按 songId 去重，含累计次数） */
  recentList: RecentPlayItem[];
  /** 新增一条播放流水（一般接 useAudioPlayer 的 'played' 事件） */
  addRecord: (input: {
    song: HistorySongSnapshot;
    playedAt?: number;
    playedMs?: number;
    /** 本次达标阈值（ms），来自 'played' 事件的 thresholdMs */
    thresholdMs?: number;
    context?: PlayHistoryRecord['context'];
  }) => void;
  /** 按 recordId 删除一条流水 */
  removeRecord: (recordId: string) => void;
  /** 删除某首歌的全部流水 */
  removeSong: (songId: number) => void;
  /** 清空历史（登出场景调用；随持久化写回空数组） */
  clear: () => void;
}
