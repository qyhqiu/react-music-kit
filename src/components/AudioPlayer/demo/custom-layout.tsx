import { AudioPlayer } from 'react-music-kit';

const service = () =>
  Promise.resolve('https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav');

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
    id: 1888381008,
    name: '如愿',
    duration: 265383,
    album: {
      id: 135011910,
      name: '如愿',
      picUrl:
        'https://p3.music.126.net/SvTfw8UsSPbt6bk-i0n3IQ==/109951166537609949.jpg',
    },
    artist: {
      name: '王菲',
      id: 9621,
    },
  },
];

export default function Demo() {
  return (
    <AudioPlayer
      service={service}
      defaultPlayList={defaultPlayList}
      audioId="custom-layout-player"
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <AudioPlayer.AlbumCover />
        <AudioPlayer.SongInfo />
        <AudioPlayer.TimeDisplay />
        <AudioPlayer.ProgressBar />
        <AudioPlayer.PrevButton />
        <AudioPlayer.PlayButton />
        <AudioPlayer.NextButton />
        <AudioPlayer.ModeButton />
        <AudioPlayer.PlayListControl />
        <AudioPlayer.PlaybackRateControl
          options={[
            {
              label: '1倍',
              value: 1,
            },
            {
              label: '1.5倍',
              value: 1.5,
            },
          ]}
        />
        <AudioPlayer.VolumeControl orientation="vertical" />
      </div>
    </AudioPlayer>
  );
}
