import type { IAudioActions } from '../audio';
import { PlayMode } from '../playMode';
import { IPlaylistActions } from './player-state';

/**
 * 上层播放器的操作。
 * 复用底层 mute/unmute，追加业务操作（切歌、切模式、seek 封装等）。
 */
export interface IPlayerActions
  extends IPlaylistActions, Pick<IAudioActions, 'mute' | 'unmute'> {
  /** 下一首 */
  playNext: () => void;
  /** 上一首 */
  playPrev: () => void;
  /** 切换播放模式 */
  onSwitchPlayMode: () => PlayMode;
  /** 拖动进度条到指定秒数 */
  onSeek: (seconds: number) => void;
  /** 快进 timeScale 秒 */
  onSeekForward: () => void;
  /** 快退 timeScale 秒 */
  onSeekBackward: () => void;
  /** 播放/暂停切换 */
  onTogglePlay: () => void;
  /** 播放 */
  onPlay: () => void;
  /**暂停 */
  onPause: () => void;
  /** 设置音量 (0~1) */
  onVolumeChange: (volume: number) => void;
  /** 设置播放倍速 */
  onRateChange: (rate: number) => void;
  /** 静音 / 取消静音 / 切 */
  onToggleMute: () => void;
}
