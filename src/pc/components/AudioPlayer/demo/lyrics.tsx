import { useState } from 'react';
import { AudioPlayer, KaraokeLyric, Lrc, Yrc } from 'react-music-kit';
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

const lrc = `[00:00.00]作词: G.E.M.邓紫棋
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

const yrc = `[0,2000](0,500,0)感(500,500,0)受(1000,500,0)停(1500,500,0)在
[2000,2000](2000,350,0)我(2350,350,0)发(2700,350,0)端(3050,350,0)的(3400,300,0)指(3700,300,0)尖
[4000,2000](4000,500,0)如(4500,500,0)何(5000,500,0)瞬(5500,500,0)间
[6000,2000](6000,400,0)冻(6400,400,0)结(6800,400,0)时(7200,400,0)间
[8000,2000](8000,500,0)记(8500,500,0)住(9000,500,0)望(9500,500,0)着
[10000,2000](10000,400,0)我(10400,400,0)坚(10800,400,0)定(11200,400,0)的(11600,400,0)双(12000,400,0)眼
[13000,2000](13000,500,0)也(13500,500,0)许(14000,500,0)已(14500,500,0)经
[15000,2000](15000,400,0)没(15400,400,0)有(15800,400,0)明(16200,400,0)天`;

const AUDIO_ID = 'lyrics-demo';

type LyricType = 'lrc' | 'yrc' | 'karaoke';

export default function Demo() {
  const [type, setType] = useState<LyricType>('yrc');
  const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs, AUDIO_ID);

  return (
    <div>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={defaultPlayList}
      />
      <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
        {(
          [
            ['lrc', 'Lrc 逐行'],
            ['yrc', 'Yrc 逐字'],
            ['karaoke', 'KaraokeLyric 跟唱'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setType(key)}
            style={{ fontWeight: type === key ? 600 : 400 }}
          >
            {label}
          </button>
        ))}
      </div>
      <div style={{ border: '1px solid #eee', borderRadius: 8 }}>
        {type === 'lrc' && (
          <Lrc lyric={lrc} currentTimeMs={currentTimeMs} offsetY={true} />
        )}
        {type === 'yrc' && (
          <Yrc lyric={yrc} currentTimeMs={currentTimeMs} offsetY={true} />
        )}
        {type === 'karaoke' && (
          <KaraokeLyric lyric={yrc} currentTimeMs={currentTimeMs} />
        )}
      </div>
    </div>
  );
}
