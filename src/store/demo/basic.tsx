import { AudioPlayer } from 'react-music-kit';
import { usePlayerActions, usePlayerStore } from 'react-music-kit/hooks';
import {
  selectCurrentSong,
  selectPlayList,
  selectPlayMode,
} from 'react-music-kit/selectors';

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
  id: 449818741,
  name: '光年之外',
  duration: 235505,
  album: { id: 35093341, name: '光年之外' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const AUDIO_ID = 'store-demo-basic';

function PlayerStorePanel() {
  // 意图态 / 音量：从 player store 订阅
  const currentSong = usePlayerStore(selectCurrentSong, AUDIO_ID);
  const playList = usePlayerStore(selectPlayList, AUDIO_ID);
  const playMode = usePlayerStore(selectPlayMode, AUDIO_ID);

  // 业务操作：由控制器统一提供
  const {
    addSongsAndPlay,
    switchToPlaylistSong,
    removeFromPlaylist,
    clearPlaylist,
  } = usePlayerActions(AUDIO_ID);

  return (
    <div style={{ marginTop: 12 }}>
      <p>
        当前歌曲：{currentSong?.name ?? '暂无'}（共 {playList.length} 首，
        模式：{playMode}）
      </p>
      <p>列表：{playList.map((song) => song.name).join('、') || '空'}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => switchToPlaylistSong(SONG_A)}>播放 A</button>
        <button onClick={() => addSongsAndPlay([SONG_B])}>播放全部（B）</button>
        <button onClick={() => removeFromPlaylist(SONG_A.id)}>移除 A</button>
        <button onClick={() => clearPlaylist()}>清空列表</button>
      </div>
    </div>
  );
}

export default function Demo() {
  return (
    <div>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={[SONG_A]}
      />
      <PlayerStorePanel />
    </div>
  );
}
