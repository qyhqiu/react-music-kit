import type { IAudioConfig } from '../audio';
import type { PlayUrlService, SongItem } from '../song';

/** 上层业务播放器的配置 = 底层配置（除 src）+ 业务配置 */
export interface IPlayerConfig extends Omit<IAudioConfig, 'src'> {
  /** 获取播放地址的服务函数 */
  service: PlayUrlService;
  /** 是否启用屏幕唤醒锁（播放时申请，暂停/后台释放） */
  enableWakeLock?: boolean;
  /** 是否启用 Media Session（锁屏 / 通知栏 / 耳机线控控制），默认 false */
  enableMediaSession?: boolean;
  defaultPlayList?: SongItem[];
  /** 快进/快退时间间隔（秒），默认 15 */
  timeScale?: number;
  /** 播放器实例 ID，多实例隔离用；不传时复用 audioId 或默认实例 */
  audioId?: string;
}
