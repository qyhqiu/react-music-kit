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

/** 播放列表业务操作（通过 useAudioPlayer 返回值 / usePlayerActions(audioId) 调用，与 store action 同源） */
export interface IPlaylistActions {
  /** 播放单曲：不在列表则加入，切换目标 ID，意图置为播放（不发起请求/不动 DOM，底层对账后自动加载） */
  switchToPlaylistSong: (song: SongItem) => void;
  /** 移除单曲；移除的是当前歌曲时自动接位（切到原下一首；列表空则停止并重置意图） */
  removeFromPlaylist: (id: number) => void;
  /** 清空列表 + 清空当前歌曲 + 播放意图置为 false */
  clearPlaylist: () => void;
  /** 仅追加歌曲（按 id 去重，全部重复时不更新引用），不改变播放意图；无有效当前歌曲时自动选中第一首用于预加载 */
  addToPlaylist: (songs: SongItem[]) => void;
  /** 播放全部：合并进列表 + 当前播放目标设为传入列表第 1 首 + 意图置为播放 */
  addSongsAndPlay: (songs: SongItem[]) => void;

  /** 在指定位置插入歌曲（按 id 去重，不改变当前播放歌曲；列表空时自动设第一首为当前） */
  insertToPlaylist: (songs: SongItem[], index: number) => void;

  /** 拖拽排序原语：移动列表项位置，不改变当前播放歌曲 */
  movePlaylistSong: (fromIndex: number, toIndex: number) => void;

  /** 整体替换播放列表；keepCurrent 默认 true，尝试保留当前歌曲 */
  replacePlaylist: (songs: SongItem[], keepCurrent?: boolean) => void;
}
