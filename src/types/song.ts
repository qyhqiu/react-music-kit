/** 歌曲数据项 */
export interface SongItem {
  id: number; // 歌曲 id
  name: string; // 歌曲名
  duration: number; // 歌曲时长（毫秒）
  album: {
    id: number; // 专辑 id
    name: string; // 专辑名
    picUrl?: string; // 专辑封面
  };
  artist: {
    id: number; // 歌手 id
    img1v1Url?: string; // 歌手头像
    name: string; // 歌手名
  };
  raw?: any;
}

/** 播放模式 */
export const playModeKeys = ['single', 'loop', 'order', 'random'];
export type PlayMode = (typeof playModeKeys)[number];

/** 播放地址服务 */
export type PlayUrlService = (
  song: SongItem,
) => Promise<string | null | undefined>;
