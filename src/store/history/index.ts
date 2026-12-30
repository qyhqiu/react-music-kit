// ⚠️ 内部模块：仅供 src/hooks/useHistory 使用，不通过包入口对外暴露。
// 业务侧统一通过 useHistory（react-music-kit/hooks）读写播放历史，
// store 实例 / 持久化生命周期由 hook 按账号 namespace 管理。
export * from './selectors';

export type {
  HistoryConfig,
  HistoryPersistOptions,
  HistorySongSnapshot,
  HistoryStorage,
  PlayHistoryRecord,
  RecentPlayItem,
} from './types';
