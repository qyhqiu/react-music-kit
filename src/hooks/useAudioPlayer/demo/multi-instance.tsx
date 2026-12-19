import type { SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const fetchPlayUrl = async (_song: SongItem) => AUDIO_URL;

const SONGS: SongItem[] = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: { id: 3189002, name: '新的心跳' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: { id: 35093341, name: '光年之外' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 144380,
    name: '天涯',
    duration: 328040,
    album: { id: 14428, name: '为爱走天涯' },
    artist: { id: 4895, name: '任贤齐' },
  },
];

const MiniPlayer = ({
  audioId,
  title,
  songs,
}: {
  audioId: string;
  title: string;
  songs: SongItem[];
}) => {
  const { currentSong, playing, playList, onTogglePlay } = useAudioPlayer({
    audioId,
    service: fetchPlayUrl,
    defaultPlayList: songs,
  });

  return (
    <div
      style={{
        padding: 12,
        border: '1px solid #ddd',
        borderRadius: 8,
        minWidth: 220,
      }}
    >
      <h4>{title}</h4>
      <p>
        当前：{currentSong?.name ?? '暂无'} · {playing ? '播放中' : '已暂停'}
      </p>
      <p>列表共 {playList.length} 首</p>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
    </div>
  );
};

export default () => {
  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <MiniPlayer
        audioId="demo-multi-a"
        title="播放器 A"
        songs={SONGS.slice(0, 2)}
      />
      <MiniPlayer
        audioId="demo-multi-b"
        title="播放器 B"
        songs={SONGS.slice(2)}
      />
    </div>
  );
};
