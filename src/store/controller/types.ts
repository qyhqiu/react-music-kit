import type { IPlayerActions } from '../../types';

/** 注册中心状态（纯数据） */
export interface PlayerControllerState {
  /** 当前注册的播放器控制器（真实控制方法的注册中心） */
  controllers: Record<string, IPlayerActions>;
}

/** 注册中心动作（纯函数） */
export interface PlayerControllerActions {
  register: (id: string, controller: IPlayerActions) => void;
  /** 传入 controller 时，仅在当前注册引用一致时才删除 */
  unregister: (id: string, controller?: IPlayerActions) => void;
}

/** 注册中心完整类型 */
export interface PlayerControllerStore
  extends PlayerControllerState, PlayerControllerActions {}
