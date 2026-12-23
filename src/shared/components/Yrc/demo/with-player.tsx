import { AudioPlayer, Yrc } from 'react-music-kit';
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

const lyric = `[0,2000](0,500,0)感(500,500,0)受(1000,500,0)停(1500,500,0)在
[2000,2000](2000,350,0)我(2350,350,0)发(2700,350,0)端(3050,350,0)的(3400,300,0)指(3700,300,0)尖
[4000,2000](4000,500,0)如(4500,500,0)何(5000,500,0)瞬(5500,500,0)间
[6000,2000](6000,400,0)冻(6400,400,0)结(6800,400,0)时(7200,400,0)间
[8000,2000](8000,500,0)记(8500,500,0)住(9000,500,0)望(9500,500,0)着
[10000,2000](10000,400,0)我(10400,400,0)坚(10800,400,0)定(11200,400,0)的(11600,400,0)双(12000,400,0)眼
[13000,2000](13000,500,0)也(13500,500,0)许(14000,500,0)已(14500,500,0)经
[15000,2000](15000,400,0)没(15400,400,0)有(15800,400,0)明(16200,400,0)天`;

const AUDIO_ID = 'yrc-with-player-demo';

export default function Demo() {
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
        <Yrc lyric={lyric} currentTimeMs={currentTimeMs} />
      </div>
    </div>
  );
}
