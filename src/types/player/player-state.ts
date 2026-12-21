import type { IAudioState } from '../audio';
import type { PlayMode } from '../playMode';
import type { SongItem } from '../song';

/**
 * 上层播放器暴露的状态。
 * 复用底层状态中「业务需要」的子集，并追加业务状态。
 */
export interface IPlayerState extends Omit<IAudioState, 'src' | 'paused'> {
  /** 当前播放列表 */
  playList: SongItem[];
  /** 当前播放的歌曲对象 */
  currentSong: SongItem | null;
  /** 当前播放模式 */
  playMode: PlayMode;
}

/** 播放列表业务操作 */
export interface IPlaylistActions {
  switchToPlaylistSong: (song: SongItem) => void;
  removeFromPlaylist: (id: number) => void;
  clearPlaylist: () => void;
  addToPlaylist: (songs: SongItem[]) => void;
  addSongsAndPlay: (songs: SongItem[]) => void;
}
