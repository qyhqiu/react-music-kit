import type { SongItem } from '../../types/song';

/**
 * 历史记录中的歌曲快照。
 * 默认直接复用 SongItem；如果 SongItem 体积大/含瞬态字段（如临时 url），
 * 可改为 Pick<SongItem, 'id' | ...> 或 Omit<SongItem, 'url'>。
 */
export type HistorySongSnapshot = SongItem;

/** 一条播放历史流水 */
export interface PlayHistoryRecord {
  /** 唯一 id（同一首歌多次播放为多条流水） */
  recordId: string;
  song: HistorySongSnapshot;
  /** 本次达标播放的完成时间（时间戳 ms） */
  playedAt: number;
  /** 本次实际累计播放时长（ms） */
  playedMs?: number;
  /** 本次达标阈值（ms）：min(minPlayMs, duration × minPlayRatio)，供统计口径审计（如分析"卡线达标"占比） */
  thresholdMs?: number;
  /**
   * 上下文（可选）：点击历史时恢复当时的队列并定位到 song.id。
   * - playlistId：来源歌单（业务自定义）；
   * - queueSongIds：当时队列的歌曲 id 序列（引用，不含歌曲数据）。
   *   业务侧解析回 SongItem[] 后，配合 usePlayerActions 的
   *   addSongsAndPlay / switchToPlaylistSong 重建队列并定位。
   */
  context?: {
    playlistId?: string;
    queueSongIds?: number[];
  };
}

/** “最近播放”视图项（按 songId 去重） */
export interface RecentPlayItem {
  song: HistorySongSnapshot;
  lastPlayedAt: number;
  playCount: number;
  /**
   * 累计有效播放时长（ms）：当前保留流水窗口（受 maxRecords 截断）内的
   * playedMs 求和。全生命周期统计口径需业务自建聚合（历史窗口不等于全量）。
   */
  totalPlayedMs: number;
}

/**
 * 持久化存储适配：value 直接读写 `PlayHistoryRecord[]`（结构化数据）。
 * 序列化由适配器负责，kit 不做任何 JSON 处理：
 * - IndexedDB / 小程序 wx 等原生支持结构化数据的存储，直接存取对象数组，
 *   DevTools 可展开查看；
 * - localStorage / AsyncStorage 等字符串型存储，适配器内部自行
 *   JSON.stringify / JSON.parse。
 * kit 不内置任何平台实现，由业务注入。
 */
export interface HistoryStorage {
  getItem: (
    key: string,
  ) => PlayHistoryRecord[] | null | Promise<PlayHistoryRecord[] | null>;
  setItem: (key: string, value: PlayHistoryRecord[]) => void | Promise<void>;
  removeItem: (key: string) => void | Promise<void>;
}

/** store 创建配置（仅内存行为，与持久化无关） */
export interface HistoryConfig {
  /** 流水最大条数，默认 1000 */
  maxRecords?: number;
  /** 同歌幂等窗口（ms），默认 30s，避免重复上报产生多条 */
  dedupeWindowMs?: number;
}

/**
 * 持久化挂载配置。
 * ⚠️ storage / storageKey 必传：账号 key 由业务拼（`app:history:${userId}`），
 * 平台存储由业务注入，kit 不内置 localStorage 等平台依赖。
 */
export interface HistoryPersistOptions {
  /** 持久化 key，业务按账号拼：`app:history:${userId}` */
  storageKey: string;
  /** 平台存储适配（Web localStorage / 小程序 wx / RN AsyncStorage） */
  storage: HistoryStorage;
  /** 写回 debounce（ms），默认 500 */
  debounceMs?: number;
}
