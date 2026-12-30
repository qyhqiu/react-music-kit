import type { IPlayerActions } from './player-actions';
import type { IPlayerConfig } from './player-config';
import type { PlayerSnapshot, RestoreSnapshotOptions } from './player-snapshot';
import type { IPlayerState, IPlaylistActions } from './player-state';

/** 上层业务播放器入参 = 业务配置 */
export type IPlayerProps = IPlayerConfig;

/** 上层业务播放器返回值 = 业务状态 + 业务操作 */
export interface IPlayerReturnProps
  extends IPlayerState, IPlayerActions, IPlaylistActions {
  /** 导出播放状态快照（进度记忆 / 跨端同步用；持久化由业务负责） */
  getSnapshot: () => PlayerSnapshot;
  /** 恢复快照（Partial 合并，缺省字段不动；恢复歌曲走正常加载流程，进度等 isReady 后自动 seek） */
  restoreSnapshot: (
    snapshot: Partial<PlayerSnapshot>,
    opts?: RestoreSnapshotOptions,
  ) => void;
}
