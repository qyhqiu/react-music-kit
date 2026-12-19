import { AudioPlayer, Lrc } from 'react-music-kit';
import { usePlaybackTimeStore } from 'react-music-kit/hooks';
import { selectPlaybackTimeMs } from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

const defaultPlayList = [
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
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

const lyric = `[00:00.00]作词: G.E.M.邓紫棋
[00:01.00]作曲: G.E.M.邓紫棋
[00:02.00]编曲: Lupo Groinig
[00:03.00]感受停在我发端的指尖
[00:06.00]如何瞬间冻结时间
[00:09.00]记住望着我坚定的双眼
[00:12.00]也许已经没有明天
[00:15.00]面对浩瀚的星海
[00:18.00]我们微小得像尘埃
[00:21.00]漂浮在一片无奈
[00:24.00]缘分让我们相遇乱世以外
[00:27.00]命运却要我们危难中相爱
[00:30.00]也许未来遥远在光年之外`;

const AUDIO_ID = 'lrc-with-player-demo';

export default function Demo() {
  // 从播放器的高精度时间 store 订阅毫秒值（由 useAudioPlayer 的 rAF 同步写入）
  const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs, AUDIO_ID);

  return (
    <div>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={defaultPlayList}
      />
      <div
        style={{
          height: 260,
          marginTop: 12,
          border: '1px solid #eee',
          borderRadius: 8,
        }}
      >
        <Lrc lyric={lyric} currentTimeMs={currentTimeMs} />
      </div>
    </div>
  );
}
