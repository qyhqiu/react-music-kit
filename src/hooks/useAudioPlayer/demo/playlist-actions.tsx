import type { SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const fetchPlayUrl = async (_song: SongItem) => AUDIO_URL;

const SONG_A: SongItem = {
  id: 36270426,
  name: '来自天堂的魔鬼',
  duration: 245493,
  album: { id: 3189002, name: '新的心跳' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const SONG_B: SongItem = {
  id: 449818741,
  name: '光年之外',
  duration: 235505,
  album: { id: 35093341, name: '光年之外' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const SONG_C: SongItem = {
  id: 144380,
  name: '天涯',
  duration: 328040,
  album: { id: 14428, name: '为爱走天涯' },
  artist: { id: 4895, name: '任贤齐' },
};

export default () => {
  const {
    playList,
    currentSong,
    playing,
    onTogglePlay,
    addToPlaylist,
    addSongsAndPlay,
    switchToPlaylistSong,
    removeFromPlaylist,
    clearPlaylist,
  } = useAudioPlayer({
    audioId: 'demo-playlist',
    service: fetchPlayUrl,
    defaultPlayList: [SONG_A],
  });

  return (
    <div>
      <p>
        当前歌曲：{currentSong?.name ?? '暂无'}（{playing ? '播放中' : '已暂停'}
        ）
      </p>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={() => addToPlaylist([SONG_B])}>追加歌曲 B</button>
      <button onClick={() => addSongsAndPlay([SONG_C])}>播放歌曲 C</button>
      <button onClick={clearPlaylist}>清空列表</button>
      <ul>
        {playList.map((song, index) => (
          <li key={song.id}>
            {index + 1}. {song.name}
            <button onClick={() => switchToPlaylistSong(song)}>播放</button>
            <button onClick={() => removeFromPlaylist(song.id)}>移除</button>
          </li>
        ))}
      </ul>
    </div>
  );
};
