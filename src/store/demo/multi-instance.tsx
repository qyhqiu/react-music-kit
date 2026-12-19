import { AudioPlayer } from 'react-music-kit';
import { usePlayerActions, usePlayerStore } from 'react-music-kit/hooks';
import { selectCurrentSong, selectPlayList } from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

const SONG_A = {
  id: 36270426,
  name: '来自天堂的魔鬼',
  duration: 245493,
  album: { id: 3189002, name: '新的心跳' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const SONG_B = {
  id: 144380,
  name: '天涯',
  duration: 328040,
  album: { id: 14428, name: '为爱走天涯' },
  artist: { id: 4895, name: '任贤齐' },
};

function PlayerPanel({
  audioId,
  label,
  song,
}: {
  audioId: string;
  label: string;
  song: typeof SONG_A;
}) {
  const currentSong = usePlayerStore(selectCurrentSong, audioId);
  const playList = usePlayerStore(selectPlayList, audioId);
  const { switchToPlaylistSong } = usePlayerActions(audioId);

  return (
    <div
      style={{
        padding: 12,
        border: '1px solid #ddd',
        borderRadius: 8,
        minWidth: 220,
      }}
    >
      <h4>
        {label}（{audioId}）
      </h4>
      <p>当前：{currentSong?.name ?? '暂无'}</p>
      <p>列表共 {playList.length} 首</p>
      <button onClick={() => switchToPlaylistSong(song)}>播放本实例歌曲</button>
    </div>
  );
}

export default function Demo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <AudioPlayer
        audioId="store-demo-a"
        service={service}
        defaultPlayList={[SONG_A]}
      />
      <AudioPlayer
        audioId="store-demo-b"
        service={service}
        defaultPlayList={[SONG_B]}
      />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <PlayerPanel audioId="store-demo-a" label="实例 A" song={SONG_A} />
        <PlayerPanel audioId="store-demo-b" label="实例 B" song={SONG_B} />
      </div>
    </div>
  );
}
