import type { IPlayerActions } from './player-actions';
import type { IPlayerConfig } from './player-config';
import type { IPlayerState, IPlaylistActions } from './player-state';

/** 上层业务播放器入参 = 业务配置 */
export interface IPlayerProps extends IPlayerConfig {}

/** 上层业务播放器返回值 = 业务状态 + 业务操作 */
export interface IPlayerReturnProps
  extends IPlayerState, IPlayerActions, IPlaylistActions {}
