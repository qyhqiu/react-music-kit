import {
  AudioPlayer,
  type PlayUrlService,
  type SongItem,
} from 'react-music-kit';

import { message } from 'antd';
import './custom-bar-player.less';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

const defaultPlayList: SongItem[] = [
  {
    id: 449818741,
    name: '静音恋人 (两颗缠绕的心)',
    duration: 206000,
    album: {
      id: 35093341,
      name: '静音恋人',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: { id: 7763, name: '礼越' },
  },
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: {
      id: 3189002,
      name: '新的心跳',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

export default function CustomBarPlayer() {
  return (
    <div>
      <p>
        <span style={{ color: '#999' }}>
          通过自定义布局和样式 可通过 onModeChange 回调监听播放模式切换事件。
        </span>
      </p>

      <AudioPlayer
        audioId="custom-bar-demo"
        service={service}
        defaultPlayList={defaultPlayList}
        className="custom-bar-player"
        onModeChange={(mode) => {
          message.info({ content: `已切换为「${mode.title}」` });
        }}
      >
        {/* 左侧：封面 + 播放控制 */}
        <div className="bar-left">
          <div className="bar-cover-wrap">
            <AudioPlayer.AlbumCover />
          </div>
          <div className="bar-controls">
            <AudioPlayer.PrevButton />
            <AudioPlayer.PlayButton />
            <AudioPlayer.NextButton />
          </div>
        </div>

        {/* 中间：歌曲信息 + 时间 + 进度 */}
        <div className="bar-center">
          <div className="bar-meta">
            <AudioPlayer.SongInfo />
            <AudioPlayer.TimeDisplay />
          </div>
          <AudioPlayer.ProgressBar />
        </div>

        {/* 右侧：业务按钮 + 播放器原子按钮 */}
        <div className="bar-right">
          {/* 播放器：静音/音量 */}
          <AudioPlayer.VolumeControl orientation="vertical" />

          {/* 播放器：播放模式 */}
          <AudioPlayer.ModeButton />

          {/* 播放器：播放列表 */}
          <AudioPlayer.PlayListControl />
        </div>
      </AudioPlayer>
    </div>
  );
}
