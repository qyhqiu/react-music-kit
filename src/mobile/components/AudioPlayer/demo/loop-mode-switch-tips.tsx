import { Toast } from 'antd-mobile';
import { AudioPlayer } from 'react-music-kit/mobile';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

// 播放地址服务：入参歌曲、出参可播放 URL；返回 null/undefined 表示无地址
const service = () => Promise.resolve(AUDIO_SRC);

const defaultPlayList = [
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
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://p3.music.126.net/fkqFqMaEt0CzxYS-0NpCog==/18587244069235039.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
];

export default function Demo() {
  return (
    <div>
      <AudioPlayer
        audioId="basic-loop-mode-player"
        service={service}
        defaultPlayList={defaultPlayList}
        onModeChange={(mode) => {
          Toast.show({ content: `已切换为「${mode.title}」` });
        }}
      >
        <div className="music-kit-mobile-audio-player-preset-container m-default-preset-container">
          <div className="flex-c top">
            <AudioPlayer.ProgressBar />
            <AudioPlayer.TimeDisplay split>
              <AudioPlayer.TimeDisplay.CurrentTime />
              <AudioPlayer.TimeDisplay.Duration />
            </AudioPlayer.TimeDisplay>
          </div>

          <div className="control">
            <AudioPlayer.ModeButton />
            <div className="flex-c middle">
              <AudioPlayer.PrevButton />
              <AudioPlayer.PlayButton />
              <AudioPlayer.NextButton />
            </div>
            <AudioPlayer.PlayListControl />
          </div>
        </div>
      </AudioPlayer>
    </div>
  );
}
