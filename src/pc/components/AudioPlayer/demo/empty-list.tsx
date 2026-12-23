import { AudioPlayer } from 'react-music-kit';
import {
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from 'react-music-kit/hooks';
import {
  selectCurrentSong,
  selectDuration,
  selectPlayList,
  selectPlaybackTimeSeconds,
  selectPlaying,
} from 'react-music-kit/selectors';

const formatSeconds = (value: number) => {
  const total = Math.max(0, Math.floor(value || 0));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

const service = () =>
  Promise.resolve('https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav');

const SONG_A = {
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
    img1v1Url:
      'https://p3.music.126.net/oJorrgJ3IotZUAbZkBMuFw==/109951167771736533.jpg',
    name: 'G.E.M.邓紫棋',
    id: 7763,
  },
};

const SONG_B = {
  id: 144380,
  name: '天涯',
  duration: 328040,
  album: {
    id: 14428,
    name: '为爱走天涯',
    picUrl:
      'https://p4.music.126.net/gzY480I8iog5p0RnuYjV2Q==/109951165611278716.jpg',
  },
  artist: { name: '任贤齐', id: 4895 },
};

function EmptyListPlayer() {
  // 状态：按需订阅，细粒度更新
  const playing = usePlayerPhysicalStore(selectPlaying);
  const currentSong = usePlayerStore(selectCurrentSong);
  const playList = usePlayerStore(selectPlayList);
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
  const duration = usePlayerPhysicalStore(selectDuration);

  // 操作：一次性拿全（含播放列表操作），引用稳定，不会导致重渲染
  const {
    onTogglePlay,
    playNext,
    playPrev,
    onSeek,
    addSongsAndPlay,
    addToPlaylist,
  } = usePlayerActions();

  return (
    <div>
      {/* AlbumCover 内置加载态：有歌曲且未就绪 / 缓冲中时自动显示 Loading，就绪后渲染 children 覆盖层 */}
      <AudioPlayer.AlbumCover />

      <h3>{currentSong?.name ?? '未播放'}</h3>
      <p>
        {formatSeconds(currentTime)}/{formatSeconds(duration)} :: 列表{' '}
        {playList.length} 首
      </p>

      <button onClick={playPrev}>上一首</button>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={playNext}>下一首</button>
      <button onClick={() => onSeek(60)}>跳到 60s</button>

      {/* 播放全部：合并进列表 + 目标设为第 1 首 + 意图置为播放（点完就开始放） */}
      <button onClick={() => addSongsAndPlay([SONG_A])}>addSongsAndPlay</button>

      {/* 仅追加：不改变播放意图，适合「添加到播放列表」场景 */}
      <button onClick={() => addToPlaylist([SONG_B])}>addToPlaylist</button>
    </div>
  );
}

export default function Demo() {
  // 不传 defaultPlayList：初始列表为空，靠上面的按钮填充
  return (
    <AudioPlayer service={service} audioId="empty-list-player">
      <EmptyListPlayer />
    </AudioPlayer>
  );
}
