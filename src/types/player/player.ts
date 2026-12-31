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
  /**
   * 恢复快照（Partial 合并，缺省字段不动；恢复歌曲走正常加载流程）。
   * 恢复 = 更新 UI 状态 + 按播放器 `autoPlay` prop 决定是否续播
   * （与「seek 即播放」对齐）：
   * - 播放器 `autoPlay: true`：尝试续播到快照位置；被浏览器自动播放策略
   *   拦截（无手势）时意图自动回退为暂停（UI 如实显示未播放）、进度仍
   *   恢复到快照位置，并触发 `autoPlayBlocked` 业务事件（经 onEvent 监听，
   *   检测在 useMedia 底层，restoreSnapshot 无额外回调）
   * - 播放器 `autoPlay: false`（默认）：不续播，只更新 UI 状态
   * opts.restoreTime（默认 true）控制是否恢复进度。
   */
  restoreSnapshot: (
    snapshot: Partial<PlayerSnapshot>,
    opts?: RestoreSnapshotOptions,
  ) => void;
}
